package com.tms.system.contract.domain.vo;

import lombok.Data;

/**
 * 托运合同状态数量统计
 */
@Data
public class ContractStatusCount {

    /** 合同状态（ROLLUP 汇总行为 all） */
    private String contractStatus;

    /** 该状态下的合同数量 */
    private Long count;
}
