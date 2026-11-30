package com.tms.system.system.domain.enums;

import java.util.Objects;
import lombok.Getter;

/**
 * 组织类型。编码与库表 company_type 一致：platform 平台内部、customer 客户、carrier 承运商。
 * 客户、承运商的公司分别来自客户管理、承运商管理。平台内部没有这两张表的数据，
 * 公司 ID 固定为 {@link #PLATFORM_ORG_ID}，公司名称用 {@link #info}，查询时落到 company_name。
 */
@Getter
public enum OrgType {
    /** 平台内部 */
    PLATFORM("platform", "平台内部"),
    /** 客户 */
    CUSTOMER("customer", "客户"),
    /** 承运商 */
    CARRIER("carrier", "承运商");

    /** 平台内部固定公司 ID。不占用客户、承运商自增主键 */
    public static final long PLATFORM_ORG_ID = 0L;

    /** 平台内部公司名称，对应列表字段 company_name */
    public static final String PLATFORM_COMPANY_NAME = PLATFORM.info;

    private final String code;
    private final String info;

    OrgType(String code, String info) {
        this.code = code;
        this.info = info;
    }

    /** 是否为该类型 */
    public boolean matches(String code) {
        return this.code.equals(code);
    }

    /** 按编码解析，空值和未知码都当作平台内部 */
    public static OrgType fromCode(String code) {
        if (code == null || code.isEmpty()) {
            return PLATFORM;
        }
        for (OrgType type : values()) {
            if (type.code.equals(code)) {
                return type;
            }
        }
        return PLATFORM;
    }

    /** 归一成库里的编码 */
    public static String normalize(String companyType) {
        return fromCode(companyType).code;
    }

    public static boolean isPlatform(String companyType) {
        return PLATFORM.matches(normalize(companyType));
    }

    public static boolean isCustomer(String companyType) {
        return CUSTOMER.matches(companyType);
    }

    public static boolean isCarrier(String companyType) {
        return CARRIER.matches(companyType);
    }

    public static boolean isExternal(String companyType) {
        return isCustomer(companyType) || isCarrier(companyType);
    }

    public static boolean same(String companyType, Long companyId, String otherType, Long otherId) {
        return normalize(companyType).equals(normalize(otherType)) && Objects.equals(companyId, otherId);
    }
}
