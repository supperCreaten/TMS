package com.tms.system.contract.domain.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Date;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.common.annotation.Excel;
import lombok.Data;

/**
 * TMS托运合同列表/详情展示对象 (VO)
 * 对应前端 ConsignmentRow 数据结构
 */
@Data
public class TmsCsgnContractVO implements Serializable {

    private static final long serialVersionUID = 1L;

    /** 主键ID */
    private Long id;

    /** 合同编号 */
    @Excel(name = "合同编号")
    private String contractNo;

    /** 关联订单ID */
    private Long orderId;

    /** 关联订单号 */
    @Excel(name = "关联订单号")
    private String orderNo;

    /** 合同名称 */
    @Excel(name = "合同名称")
    private String contractName;

    /** 合同状态（0草稿 1待签署 2已签署 3变更中 4已作废） */
    @Excel(name = "合同状态", readConverterExp = "0=草稿,1=待签署,2=已签署,3=变更中,4=已作废")
    private String contractStatus;

    /** 甲方 */
    @Excel(name = "甲方")
    private String partyA;

    /** 乙方 */
    @Excel(name = "乙方")
    private String partyB;

    /** 合同金额 */
    @Excel(name = "合同金额")
    private BigDecimal contractAmount;

    /** 合同开始时间 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Excel(name = "合同开始时间", width = 30, dateFormat = "yyyy-MM-dd")
    private LocalDate contractStartTime;

    /** 合同结束时间 */
    @JsonFormat(pattern = "yyyy-MM-dd")
    @Excel(name = "合同结束时间", width = 30, dateFormat = "yyyy-MM-dd")
    private LocalDate contractEndTime;

    /** 客户报价(元) */
    @Excel(name = "客户报价(元)")
    private BigDecimal customerQuote;

    /** 创建人 */
    @Excel(name = "创建人")
    private String createBy;

    /** 创建时间 */
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    @Excel(name = "创建时间", width = 30, dateFormat = "yyyy-MM-dd HH:mm:ss")
    private Date createTime;
}
