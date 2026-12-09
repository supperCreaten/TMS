package com.tms.system.contract.domain.enums;

/**
 * 托运合同签署方（与 tms_csgn_contract_sign.party 一致）
 */
public enum ContractParty {
    /** 甲方 */
    A("A", "甲方"),
    /** 乙方 */
    B("B", "乙方");

    private final String code;
    private final String info;

    ContractParty(String code, String info) {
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
     * 按方别码解析枚举，未知码返回 null
     */
    public static ContractParty fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return null;
        }
        for (ContractParty party : values()) {
            if (party.code.equalsIgnoreCase(code.trim())) {
                return party;
            }
        }
        return null;
    }
}
