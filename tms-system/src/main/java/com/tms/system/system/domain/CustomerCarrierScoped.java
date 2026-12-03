package com.tms.system.system.domain;

/**
 * 按客户/承运商隔离的业务查询参数。
 */
public interface CustomerCarrierScoped {

    void setCustomerId(Long customerId);

    void setCarrierId(Long carrierId);
}
