package com.tms.system.contract.domain.dto;

import com.tms.common.core.domain.BaseEntity;
import lombok.Data;
import lombok.EqualsAndHashCode;
import jakarta.validation.constraints.*;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;

import com.fasterxml.jackson.annotation.JsonFormat;

/**
 * TMS托运合同新增/修改对象 (DTO)
 */
@Data
@EqualsAndHashCode(callSuper = true)
public class TmsCsgnContractSaveDTO extends BaseEntity implements Serializable {

    private static final long serialVersionUID = 1L;

    /**
     * 主键ID (新增时为空，修改时必填)
     */
    private Long id;

    /**
     * 合同编号（留空则服务端按 YS+yyyyMMdd+0001 自增生成）
     */
    @Size(max = 50, message = "合同编号长度不能超过50个字符")
    private String contractNo;

    /**
     * 关联订单ID
     */
    private Long orderId;

    /**
     * 关联订单号
     */
    @Size(max = 50, message = "关联订单号长度不能超过50个字符")
    private String orderNo;

    /**
     * 合同名称（留空则服务端自动生成：partyA-partyB托运合同）
     */
    @Size(max = 100, message = "合同名称长度不能超过100个字符")
    private String contractName;

    /**
     * 合同状态 (必填)
     */
    private String contractStatus;

    /**
     * 甲方 (必填)
     */
    @NotBlank(message = "甲方不能为空")
    @Size(max = 100, message = "甲方名称长度不能超过100个字符")
    private String partyA;

    /**
     * 乙方 (必填)
     */
    @NotBlank(message = "乙方不能为空")
    @Size(max = 100, message = "乙方名称长度不能超过100个字符")
    private String partyB;

    /**
     * 合同金额 (必填，且必须大于等于0)
     */
    @NotNull(message = "合同金额不能为空")
    @DecimalMin(value = "0.00", message = "合同金额不能小于0")
    @Digits(integer = 16, fraction = 2, message = "合同金额格式不正确，最多保留两位小数")
    private BigDecimal contractAmount;

    /**
     * 合同开始时间 (必填)
     */
    @NotNull(message = "合同开始时间不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date contractStartTime;

    /**
     * 合同结束时间 (必填)
     */
    @NotNull(message = "合同结束时间不能为空")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private Date contractEndTime;

    /**
     * 客户报价(元) (可选，若有则必须大于等于0)
     */
    @DecimalMin(value = "0.00", message = "客户报价不能小于0")
    @Digits(integer = 16, fraction = 2, message = "客户报价格式不正确，最多保留两位小数")
    private BigDecimal customerQuote;

    /** 合同PDF访问路径 */
    private String pdfUrl;

    /** 合同PDF文件ID */
    private Long pdfFileId;

    /** 电子签署存证编号 */
    private String evidenceNo;

}