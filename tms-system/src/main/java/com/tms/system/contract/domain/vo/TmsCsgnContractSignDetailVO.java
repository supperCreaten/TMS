package com.tms.system.contract.domain.vo;

import java.io.Serializable;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import com.fasterxml.jackson.annotation.JsonFormat;
import com.tms.system.order.domain.vo.TmsOrderCargoVo;
import lombok.Data;

/**
 * 托运合同签署页聚合详情（出参）。
 * <p>含合同摘要、甲乙方工商信息、订单货物、双方签署状态。</p>
 */
@Data
public class TmsCsgnContractSignDetailVO implements Serializable {

    private static final long serialVersionUID = 1L;

    /** 合同主键 */
    private Long id;
    /** 合同编号 */
    private String contractNo;
    /** 关联订单 ID */
    private Long orderId;
    /** 关联订单号 */
    private String orderNo;
    /** 合同名称 */
    private String contractName;
    /** 状态：0待双方签署 / 1待甲方签署 / 2待乙方签署 / 3已签署 / 4变更中 / 5已作废 */
    private String contractStatus;
    /** 甲方名称 */
    private String partyA;
    /** 乙方名称 */
    private String partyB;
    /** 合同金额 */
    private BigDecimal contractAmount;
    /** 客户报价（金额兜底） */
    private BigDecimal customerQuote;

    @JsonFormat(pattern = "yyyy-MM-dd")
    private java.time.LocalDate contractStartTime;

    @JsonFormat(pattern = "yyyy-MM-dd")
    private java.time.LocalDate contractEndTime;

    private String remark;
    /** 已落库 PDF 访问路径 */
    private String pdfUrl;
    /** 存证号 */
    private String evidenceNo;

    /** 甲方税号 */
    private String partyATaxNo;
    private String partyAAddress;
    private String partyAContact;
    private String partyAPhone;

    /** 乙方税号 */
    private String partyBTaxNo;
    private String partyBAddress;
    private String partyBContact;
    private String partyBPhone;

    /** 发货地文案 */
    private String originText;
    /** 收货地文案 */
    private String destinationText;
    private String senderAddress;
    private String receiverAddress;
    private String transportTypeText;

    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private Date expectArriveTime;

    /** 订单货物明细 */
    private List<TmsOrderCargoVo> cargoList = new ArrayList<>();

    /** 甲方签署记录 */
    private TmsCsgnContractSignVO partyASign;
    /** 乙方签署记录 */
    private TmsCsgnContractSignVO partyBSign;

    /** 甲方是否已签 */
    private boolean partyASigned;
    /** 乙方是否已签 */
    private boolean partyBSigned;
}
