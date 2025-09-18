package com.bizsecure.portal.websocket.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Base WebSocket message structure
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public class WebSocketMessage {
    
    private String type;
    private Object data;
    private String message;
    private Long timestamp;
    
    public WebSocketMessage() {
        this.timestamp = System.currentTimeMillis();
    }
    
    public WebSocketMessage(String type, Object data) {
        this();
        this.type = type;
        this.data = data;
    }
    
    public WebSocketMessage(String type, Object data, String message) {
        this(type, data);
        this.message = message;
    }
    
    // Getters and Setters
    public String getType() {
        return type;
    }
    
    public void setType(String type) {
        this.type = type;
    }
    
    public Object getData() {
        return data;
    }
    
    public void setData(Object data) {
        this.data = data;
    }
    
    public String getMessage() {
        return message;
    }
    
    public void setMessage(String message) {
        this.message = message;
    }
    
    public Long getTimestamp() {
        return timestamp;
    }
    
    public void setTimestamp(Long timestamp) {
        this.timestamp = timestamp;
    }
}
