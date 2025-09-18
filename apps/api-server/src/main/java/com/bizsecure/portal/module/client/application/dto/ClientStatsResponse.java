package com.bizsecure.portal.module.client.application.dto;

public class ClientStatsResponse {
    
    private long total;
    private long active;
    private long inactive;
    
    // Constructors
    public ClientStatsResponse() {}
    
    public ClientStatsResponse(long total, long active, long inactive) {
        this.total = total;
        this.active = active;
        this.inactive = inactive;
    }
    
    // Getters and Setters
    public long getTotal() {
        return total;
    }
    
    public void setTotal(long total) {
        this.total = total;
    }
    
    public long getActive() {
        return active;
    }
    
    public void setActive(long active) {
        this.active = active;
    }
    
    public long getInactive() {
        return inactive;
    }
    
    public void setInactive(long inactive) {
        this.inactive = inactive;
    }
}

