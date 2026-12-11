package com.tms.system.order.domain.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 司机抢单
 */
@Data
public class TmsOrderGrabReq {
    @NotNull(message = "订单ID不能为空")
    private Long orderId;

    /** 可选：指定车辆 */
    private Long vehicleId;
}
