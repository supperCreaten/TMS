package com.tms.system.contract.pdf;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.Base64;
import java.util.List;
import jakarta.annotation.PostConstruct;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.StringUtils;

/**
 * 托运合同 HTML → PDF。
 * <p>模板与字体在进程内复用；渲染本身较重，调用方应优先读已落库 PDF。</p>
 */
@Service
public class CsgnContractPdfService {

    private static final String TEMPLATE_PATH = "templates/contract/csgn-contract.html";

    /** classpath 模板缓存（只读，进程内复用） */
    private static volatile String cachedTemplate;

    /** 已解析的中文字体文件（当前优先取本机 Windows 字体） */
    private static volatile File chineseFontFile;

    /**
     * 进程启动时固定 PDFBox 字体缓存目录，避免每次 render 写系统属性。
     */
    @PostConstruct
    public void initPdfBoxFontCache() {
        String fontCache = System.getProperty("java.io.tmpdir") + File.separator + "tms-pdfbox-fontcache";
        System.setProperty("pdfbox.fontcache", fontCache);
    }

    /**
     * 将合同模型渲染为 PDF 字节流。
     *
     * @param model 模板填充数据（含签章 data URI、水印标记等）
     * @return PDF 二进制内容
     */
    public byte[] render(CsgnContractPdfModel model) {
        try {
            String html = fillTemplate(loadTemplate(), model);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            // baseUrl 避免相对资源解析异常
            builder.withHtmlContent(html, new ClassPathResource("templates/contract/").getURL().toExternalForm());
            registerChineseFont(builder);
            builder.toStream(out);
            builder.run();
            return out.toByteArray();
        } catch (ServiceException e) {
            throw e;
        } catch (Exception e) {
            throw new ServiceException("生成合同 PDF 失败：" + e.getMessage());
        }
    }

    /**
     * 加载合同 HTML 模板（首次读 classpath，之后用内存缓存）。
     *
     * @return 原始模板字符串
     */
    private String loadTemplate() throws Exception {
        String cached = cachedTemplate;
        if (cached != null) {
            return cached;
        }
        synchronized (CsgnContractPdfService.class) {
            if (cachedTemplate != null) {
                return cachedTemplate;
            }
            ClassPathResource resource = new ClassPathResource(TEMPLATE_PATH);
            try (InputStream in = resource.getInputStream()) {
                cachedTemplate = new String(in.readAllBytes(), StandardCharsets.UTF_8);
            }
            return cachedTemplate;
        }
    }

    /**
     * 用模型字段替换模板占位符。
     *
     * @param template 原始 HTML
     * @param model    合同渲染数据
     * @return 可直接交给 OpenHTMLToPDF 的 HTML
     */
    private String fillTemplate(String template, CsgnContractPdfModel model) {
        String html = template;
        html = html.replace("{{watermark}}", model.isPendingWatermark()
                ? "<div class=\"status-badge\"><span>待签署</span></div>" : "");
        html = replace(html, "contractNo", model.getContractNo());
        html = replace(html, "evidenceNo", model.getEvidenceNo());
        html = replace(html, "partyAName", model.getPartyAName());
        html = replace(html, "partyATaxNo", model.getPartyATaxNo());
        html = replace(html, "partyAAddress", model.getPartyAAddress());
        html = replace(html, "partyAContact", model.getPartyAContact());
        html = replace(html, "partyAPhone", model.getPartyAPhone());
        html = replace(html, "partyBName", model.getPartyBName());
        html = replace(html, "partyBTaxNo", model.getPartyBTaxNo());
        html = replace(html, "partyBAddress", model.getPartyBAddress());
        html = replace(html, "partyBContact", model.getPartyBContact());
        html = replace(html, "partyBPhone", model.getPartyBPhone());
        // 货物行是已拼好的 HTML 片段，字段内部自行 escape，此处不能整体实体转义
        html = html.replace("{{cargoRows}}", buildCargoRows(model.getCargoLines()));
        html = replace(html, "totalQuantity", model.getTotalQuantity());
        html = replace(html, "totalWeight", model.getTotalWeight());
        html = replace(html, "routeText", model.getRouteText());
        html = replace(html, "transportTypeText", model.getTransportTypeText());
        html = replace(html, "contractStartTime", model.getContractStartTime());
        html = replace(html, "contractEndTime", model.getContractEndTime());
        html = replace(html, "expectArriveTime", model.getExpectArriveTime());
        html = replace(html, "amount", model.getAmount());
        html = replace(html, "amountChinese", model.getAmountChinese());
        html = replace(html, "partyASignBy", model.getPartyASignBy());
        html = replace(html, "partyASignDate", model.getPartyASignDate());
        html = replace(html, "partyBSignBy", model.getPartyBSignBy());
        html = replace(html, "partyBSignDate", model.getPartyBSignDate());
        html = html.replace("{{partyASignBlock}}", buildSignBlock(model.getPartyASignImgDataUri(), null));
        html = html.replace("{{partyBSignBlock}}",
                buildSignBlock(model.getPartyBSignImgDataUri(), model.getPartyBSealImgDataUri()));
        return html;
    }

    /**
     * 替换单个文本占位符并做 HTML 转义。
     *
     * @param html  当前 HTML
     * @param key   占位符名（不含花括号）
     * @param value 原始文本，null 视为 "-"
     * @return 替换后的 HTML
     */
    private static String replace(String html, String key, String value) {
        return html.replace("{{" + key + "}}", escape(value));
    }

    /**
     * HTML 实体转义，防止模板注入。
     *
     * @param value 原始文本
     * @return 转义后文本；null 返回 "-"
     */
    private static String escape(String value) {
        if (value == null) {
            return "-";
        }
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }

    /**
     * 组装货物明细表格行。
     *
     * @param lines 货物行；空则返回占位行
     * @return tbody 内 HTML 片段
     */
    private static String buildCargoRows(List<CsgnContractPdfModel.CargoLine> lines) {
        if (lines == null || lines.isEmpty()) {
            return "<tr><td colspan=\"5\">暂无货物明细</td></tr>";
        }
        StringBuilder sb = new StringBuilder();
        for (CsgnContractPdfModel.CargoLine line : lines) {
            sb.append("<tr>")
                    .append("<td>").append(line.getIndex()).append("</td>")
                    .append("<td class=\"name\">").append(escape(line.getCargoName())).append("</td>")
                    .append("<td>").append(escape(line.getCargoTypeText())).append("</td>")
                    .append("<td>").append(escape(line.getQuantityText())).append("</td>")
                    .append("<td>").append(escape(line.getWeightText())).append("</td>")
                    .append("</tr>");
        }
        return sb.toString();
    }

    /**
     * 组装签章区域 HTML（签名 + 可选电子章）。
     *
     * @param signDataUri 手写签名 data URI，可空
     * @param sealDataUri 电子章 data URI，可空
     * @return 签章区块 HTML；均空时返回占位文案
     */
    private static String buildSignBlock(String signDataUri, String sealDataUri) {
        if (StringUtils.isEmpty(signDataUri) && StringUtils.isEmpty(sealDataUri)) {
            return "<div class=\"sign-placeholder\">待签署 / 请完成电子签名</div>";
        }
        StringBuilder sb = new StringBuilder();
        if (StringUtils.isNotEmpty(signDataUri)) {
            sb.append("<img class=\"sign-img\" src=\"").append(signDataUri).append("\"/>");
        }
        if (StringUtils.isNotEmpty(sealDataUri)) {
            sb.append("<img class=\"seal-img\" src=\"").append(sealDataUri).append("\"/>");
        }
        return sb.toString();
    }

    /**
     * 向渲染器注册中文字体。
     *
     * @param builder OpenHTMLToPDF builder
     */
    private void registerChineseFont(PdfRendererBuilder builder) {
        File font = resolveChineseFontFile();
        builder.useFont(font, "ContractChinese", 400, PdfRendererBuilder.FontStyle.NORMAL, true);
    }

    /**
     * 解析本机可用中文字体（进程内缓存 File 引用）。
     *
     * @return 字体文件
     */
    private File resolveChineseFontFile() {
        File cached = chineseFontFile;
        if (cached != null && cached.exists()) {
            return cached;
        }
        synchronized (CsgnContractPdfService.class) {
            if (chineseFontFile != null && chineseFontFile.exists()) {
                return chineseFontFile;
            }
            String[] candidates = {
                    "C:/Windows/Fonts/simhei.ttf",
                    "C:/Windows/Fonts/simsunb.ttf",
                    "C:/Windows/Fonts/msyh.ttf"
            };
            for (String path : candidates) {
                File f = new File(path);
                if (f.exists() && f.isFile()) {
                    chineseFontFile = f;
                    return chineseFontFile;
                }
            }
            throw new ServiceException("未找到可用中文字体，请安装黑体(simhei.ttf)后重试");
        }
    }

    /**
     * 金额格式化为两位小数字符串。
     *
     * @param amount 金额，可为 null
     * @return 如 "12.30"；null 返回 "0.00"
     */
    public static String formatMoney(BigDecimal amount) {
        if (amount == null) {
            return "0.00";
        }
        return amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }

    /**
     * 将二进制转为 data URI，供 HTML 内嵌图片。
     *
     * @param bytes 图片字节
     * @param mime  MIME，如 image/png
     * @return data URI；空字节返回 null
     */
    public static String toDataUri(byte[] bytes, String mime) {
        if (bytes == null || bytes.length == 0) {
            return null;
        }
        return "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(bytes);
    }

    /**
     * 按业务存储的 profile 相对路径读取本地文件。
     *
     * @param profileUrl 形如 /profile/upload/... 的访问路径
     * @return 文件字节；不存在或失败返回 null
     */
    public static byte[] readProfileFile(String profileUrl) {
        if (StringUtils.isEmpty(profileUrl)) {
            return null;
        }
        try {
            String relative = profileUrl;
            if (relative.startsWith("/profile")) {
                relative = relative.substring("/profile".length());
            }
            File file = new File(com.tms.common.config.TmsConfig.getProfile() + relative);
            if (!file.exists() || !file.isFile()) {
                return null;
            }
            return Files.readAllBytes(file.toPath());
        } catch (Exception e) {
            return null;
        }
    }
}
