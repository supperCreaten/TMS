package com.tms.system.contract.domain.enums;

/**
 * 托运合同状态（与 tms_csgn_contract.contract_status 一致）
 */
public enum ContractStatus {
    /** 待双方签署（新建默认） */
    PENDING_BOTH("0", "待双方签署"),
    /** 待甲方签署（仅乙方已签） */
    PENDING_A("1", "待甲方签署"),
    /** 待乙方签署（仅甲方已签） */
    PENDING_B("2", "待乙方签署"),
    /** 已签署 */
    SIGNED("3", "已签署"),
    /** 变更中 */
    CHANGING("4", "变更中"),
    /** 已作废 */
    VOIDED("5", "已作废");

    private final String code;
    private final String info;

    ContractStatus(String code, String info) {
        this.code = code;
        this.info = info;
    }

    public String getCode() {
        return code;
    }

    public String getInfo() {
        return info;
    }

    /**
     * 按状态码解析枚举，未知码返回 null
     */
    public static ContractStatus fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        for (ContractStatus status : values()) {
            if (status.code.equals(code)) {
                return status;
            }
        }
        return null;
    }

    /**
     * 按状态码取中文，未知码返回原值
     */
    public static String getInfoByCode(String code) {
        ContractStatus status = fromCode(code);
        return status != null ? status.info : code;
    }
}
