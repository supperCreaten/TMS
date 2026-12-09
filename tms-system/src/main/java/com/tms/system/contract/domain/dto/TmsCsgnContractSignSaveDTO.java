package com.tms.system.contract.domain.dto;

import java.io.Serializable;
import java.util.Date;
import lombok.Data;

/**
 * 托运合同签署记录保存入参（写 tms_csgn_contract_sign）。
 */
@Data
public class TmsCsgnContractSignSaveDTO implements Serializable {

    private static final long serialVersionUID = 1L;

    /** 主键；更新时必填，新增为空 */
    private Long id;

    /** 托运合同 ID */
    private Long contractId;

    /** 签署方：A 甲方 / B 乙方 */
    private String party;

    /** 手写签名图访问路径（/profile/...） */
    private String signUrl;

    /** 电子章图访问路径（乙方可选） */
    private String sealUrl;

    /** 签署时间 */
    private Date signTime;

    /** 签署人昵称 */
    private String signBy;

    /** 创建人 */
    private String createBy;

    /** 更新人 */
    private String updateBy;
}
