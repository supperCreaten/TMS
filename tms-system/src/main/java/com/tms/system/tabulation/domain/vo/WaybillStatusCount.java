package com.tms.system.tabulation.domain.vo;

import lombok.Data;

/**
 * 运单状态数量统计
 */
@Data
public class WaybillStatusCount {

    /** 运单状态（ROLLUP 汇总行为 all） */
    private String waybillStatus;

    /** 该状态下的运单数量 */
    private Long count;
}
