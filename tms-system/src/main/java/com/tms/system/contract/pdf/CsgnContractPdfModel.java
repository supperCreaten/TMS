package com.tms.system.contract.pdf;

import java.util.ArrayList;
import java.util.List;
import lombok.Data;

/**
 * 托运合同 PDF 渲染模型（与 csgn-contract.html 占位符对应）。
 */
@Data
public class CsgnContractPdfModel {
    /** 合同编号 */
    private String contractNo;
    /** 存证号 */
    private String evidenceNo;
    /** 是否显示「待签署」水印（双方未齐签时为 true） */
    private boolean pendingWatermark;

    private String partyAName;
    private String partyATaxNo;
    private String partyAAddress;
    private String partyAContact;
    private String partyAPhone;

    private String partyBName;
    private String partyBTaxNo;
    private String partyBAddress;
    private String partyBContact;
    private String partyBPhone;

    /** 货物明细行 */
    private List<CargoLine> cargoLines = new ArrayList<>();
    /** 合计数量文案 */
    private String totalQuantity;
    /** 合计重量文案 */
    private String totalWeight;

    /** 运输线路文案 */
    private String routeText;
    private String transportTypeText;
    private String contractStartTime;
    private String contractEndTime;
    private String expectArriveTime;

    /** 金额小写（两位小数） */
    private String amount;
    /** 金额中文大写 */
    private String amountChinese;

    private String partyASignBy;
    private String partyASignDate;
    /** 甲方签名图 data URI */
    private String partyASignImgDataUri;
    private String partyBSignBy;
    private String partyBSignDate;
    /** 乙方签名图 data URI */
    private String partyBSignImgDataUri;
    /** 乙方电子章 data URI */
    private String partyBSealImgDataUri;

    /**
     * 货物明细行
     */
    @Data
    public static class CargoLine {
        /** 序号（从 1 起） */
        private int index;
        private String cargoName;
        private String cargoTypeText;
        /** 数量 + 单位 */
        private String quantityText;
        private String weightText;
    }
}
