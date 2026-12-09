#!/bin/sh
set -eu

urldecode() {
  input="$1"
  out=""
  while [ -n "$input" ]; do
    case "$input" in
      %[0-9a-fA-F][0-9a-fA-F]*)
        hex="${input#?}"
        hex="${hex%"${hex#??}"}"
        rest="${input#???}"
        oct="$(printf '%03o' "0x$hex")"
        out="${out}$(printf "\\${oct}")"
        input="$rest"
        ;;
      *)
        ch="${input%"${input#?}"}"
        out="${out}${ch}"
        input="${input#?}"
        ;;
    esac
  done
  printf '%s' "$out"
}

# Convert Render / Neon / Railway / Supabase DATABASE_URL (postgres:// or postgresql://)
# into Spring Boot datasource properties if SPRING_DATASOURCE_URL is not already set.
if [ -z "${SPRING_DATASOURCE_URL:-}" ] && [ -n "${DATABASE_URL:-}" ]; then
  case "$DATABASE_URL" in
    jdbc:postgresql://*)
      export SPRING_DATASOURCE_URL="$DATABASE_URL"
      ;;
    postgres://*|postgresql://*)
      no_scheme="${DATABASE_URL#*://}"
      case "$no_scheme" in
        */*)
          authority_part="${no_scheme%%/*}"
          path_and_query="${no_scheme#*/}"
          ;;
        *)
          authority_part="$no_scheme"
          path_and_query=""
          ;;
      esac

      case "$authority_part" in
        *@*)
          creds="${authority_part%@*}"
          hostport="${authority_part##*@}"
          case "$creds" in
            *:*)
              parsed_user="$(urldecode "${creds%%:*}")"
              parsed_pass="$(urldecode "${creds#*:}")"
              ;;
            *)
              parsed_user="$(urldecode "$creds")"
              parsed_pass=""
              ;;
          esac
          if [ -z "${SPRING_DATASOURCE_USERNAME:-}" ] && [ -n "$parsed_user" ]; then
            export SPRING_DATASOURCE_USERNAME="$parsed_user"
          fi
          if [ -z "${SPRING_DATASOURCE_PASSWORD:-}" ] && [ -n "$parsed_pass" ]; then
            export SPRING_DATASOURCE_PASSWORD="$parsed_pass"
          fi
          ;;
        *)
          hostport="$authority_part"
          ;;
      esac

      export SPRING_DATASOURCE_URL="jdbc:postgresql://${hostport}/${path_and_query}"
      ;;
  esac
fi

export TZ="${TZ:-Asia/Ho_Chi_Minh}"

exec java -Duser.timezone="${TZ}" ${JAVA_OPTS:--XX:MaxRAMPercentage=75.0 -Djava.security.egd=file:/dev/./urandom} -jar /app/app.jar
