package com.student.exchange;

import jakarta.annotation.PostConstruct;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.time.ZoneId;
import java.util.TimeZone;

@SpringBootApplication
public class StudentExchangeApplication {

    private static final String DEFAULT_TIMEZONE = "Asia/Ho_Chi_Minh";

    static {
        configureDefaultTimeZone();
    }

    @PostConstruct
    void initTimeZone() {
        configureDefaultTimeZone();
    }

    private static void configureDefaultTimeZone() {
        String tz = System.getenv("APP_TIMEZONE");
        if (tz == null || tz.isBlank()) {
            tz = System.getenv("TZ");
        }
        if (tz == null || tz.isBlank()) {
            tz = DEFAULT_TIMEZONE;
        }
        TimeZone.setDefault(TimeZone.getTimeZone(ZoneId.of(tz.trim())));
    }

    public static void main(String[] args) {
        configureDefaultTimeZone();
        SpringApplication.run(StudentExchangeApplication.class, args);
    }
}
