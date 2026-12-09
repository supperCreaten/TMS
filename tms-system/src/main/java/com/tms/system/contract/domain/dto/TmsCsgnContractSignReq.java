package com.tms.system.contract.domain.dto;

import java.io.Serializable;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

/**
 * 托运合同电子签署请求入参。
 */
@Data
public class TmsCsgnContractSignReq implements Serializable {

    private static final long serialVersionUID = 1L;

    /** 合同主键 */
    @NotNull(message = "合同ID不能为空")
    private Long contractId;

    /**
     * 签署方。
     * <ul>
     *   <li>A — 甲方（客户）</li>
     *   <li>B — 乙方（承运商）</li>
     * </ul>
     */
    @NotBlank(message = "签署方不能为空")
    private String party;

    /**
     * 手写签名 PNG Base64。
     * <p>可带 {@code data:image/png;base64,} 前缀，服务端会剥离后解码。</p>
     */
    @NotBlank(message = "签名不能为空")
    private String signatureBase64;

    /**
     * 电子章图片 Base64（乙方可选）。
     * <p>同样支持 data URL 前缀；甲方签署时忽略。</p>
     */
    private String sealBase64;
}
