package com.student.exchange.service;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class DealException extends RuntimeException {
    private final HttpStatus status;
    public DealException(HttpStatus status, String message) { super(message); this.status = status; }
    public static DealException conflict(String message) { return new DealException(HttpStatus.CONFLICT, message); }
    public static DealException missing(String message) { return new DealException(HttpStatus.NOT_FOUND, message); }
}
