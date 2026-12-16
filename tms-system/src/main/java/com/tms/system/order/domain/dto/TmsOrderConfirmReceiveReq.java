package com.tms.system.order.domain.dto;

import java.util.List;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 客户确认收货（按订单货物，不暴露运单）
 */
@Data
public class TmsOrderConfirmReceiveReq {
    @NotNull(message = "订单ID不能为空")
    private Long orderId;

    /**
     * 要确认的货物ID；为空则确认该订单下全部「待确认」货物
     */
    private List<Long> cargoIds;
}
