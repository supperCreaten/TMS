package com.tms.system.order.domain.vo;

import lombok.Data;

/**
 * 订单状态数量统计
 */
@Data
public class OrderStatusCount {

    /** 订单状态（ROLLUP 汇总行为 all） */
    private String orderStatus;

    /** 该状态下的订单数量 */
    private Long count;
}
