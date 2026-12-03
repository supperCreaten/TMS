package com.tms.system.contract.domain.dto;

import com.tms.system.system.domain.CustomerCarrierScoped;
import lombok.Data;
import java.io.Serializable;

/**
 * TMS托运合同查询参数对象 (DTO)
 * 对应前端 formConfig 搜索表单
 */
@Data
public class TmsCsgnContractQueryDTO implements Serializable, CustomerCarrierScoped {

    private static final long serialVersionUID = 1L;

    /**
     * 关联订单ID (精确匹配)
     */
    private Long orderId;

    /** 客户ID（服务端按登录组织注入） */
    private Long customerId;

    /** 承运商ID（服务端按登录组织注入） */
    private Long carrierId;

    /**
     * 合同编号 (模糊查询)
     */
    private String contractNo;

    /**
     * 合同名称 (模糊查询)
     */
    private String contractName;

    /**
     * 合同状态 (精确匹配)
     */
    private String contractStatus;

    /**
     * 合同有效期 - 开始日期
     * 前端 DateRangePicker 通常传数组，后端可接收为 List<String> 或拆分为两个字段
     */
    private String contractStartTimeBegin;

    /**
     * 合同有效期 - 结束日期
     */
    private String contractStartTimeEnd;

    /**
     * 创建时间
     */
    private String createTime;
}
