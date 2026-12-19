package com.tms.system.contract.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.contract.domain.dto.TmsCsgnContractQueryDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSaveDTO;
import com.tms.system.contract.domain.dto.TmsCsgnContractSignReq;
import com.tms.system.contract.domain.vo.TmsCsgnContractVO;
import com.tms.system.contract.service.TmsCsgnContractService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;

/**
 * 托运合同管理（对齐 /api/csgnContract）
 */
@RestController
@Tag(name = "托运合同管理")
@RequestMapping("/csgnContract")
public class TmsCsgnContractController extends BaseController {
    @Autowired
    private TmsCsgnContractService csgnContractService;

    @PreAuthorize("@ss.hasPermi('contract:consignment:list')")
    @Operation(summary = "托运合同分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsCsgnContractQueryDTO query) {
        startPage();
        List<TmsCsgnContractVO> list = csgnContractService.selectCsgnContractList(query);
        clearPage();
        Map<String, String> totalInfo = csgnContractService.countFormContractStatus();
        Map<String, Object> extra = new HashMap<>();
        extra.put("totalInfo", totalInfo);
        return getDataTable(list, extra);
    }

    @PreAuthorize("@ss.hasPermi('contract:consignment:create')")
    @Log(title = "托运合同", businessType = BusinessType.INSERT)
    @Operation(summary = "新增托运合同")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsCsgnContractSaveDTO req) {
        return toAjax(csgnContractService.insertCsgnContract(req));
    }

    @PreAuthorize("@ss.hasPermi('contract:consignment:edit')")
    @Log(title = "托运合同", businessType = BusinessType.UPDATE, bizId = "#req.id")
    @Operation(summary = "修改托运合同")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsCsgnContractSaveDTO req) {
        if (req.getId() == null) {
            return error("合同ID不能为空");
        }
        return toAjax(csgnContractService.updateCsgnContract(req));
    }

    @PreAuthorize("@ss.hasPermi('contract:consignment:detail')")
    @Operation(summary = "托运合同详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(csgnContractService.selectCsgnContractById(id));
    }

    /**
     * 签署页聚合详情。
     *
     * @param id 合同主键
     * @return data = {@link com.tms.system.contract.domain.vo.TmsCsgnContractSignDetailVO}
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:sign')")
    @Operation(summary = "托运合同签署详情（可顺带生成首份PDF）")
    @PostMapping("/querySignDetail/{id}")
    public AjaxResult querySignDetail(@PathVariable("id") Long id) {
        return success(csgnContractService.selectSignDetail(id));
    }

    /**
     * 预览合同 PDF：优先返回已落库文件；缺失时再渲染。
     *
     * @param id       合同主键
     * @param response 直接写入 application/pdf 流
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:sign')")
    @Operation(summary = "预览合同PDF（优先读落库文件，前端转 blob URL）")
    @PostMapping("/previewPdf/{id}")
    public void previewPdf(@PathVariable("id") Long id, HttpServletResponse response) throws Exception {
        byte[] pdf = csgnContractService.previewPdf(id);
        response.reset();
        response.setContentType(MediaType.APPLICATION_PDF_VALUE);
        response.setHeader("Content-Disposition", "inline; filename=\"csgn-contract.pdf\"");
        response.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        response.setContentLength(pdf.length);
        response.getOutputStream().write(pdf);
        response.getOutputStream().flush();
    }

    /**
     * 甲/乙方电子签署。
     *
     * @param req 签署入参
     * @return data = 最新签署详情
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:sign')")
    @Log(title = "托运合同签署", businessType = BusinessType.UPDATE, bizId = "#req.contractId")
    @Operation(summary = "签署托运合同（落签后重渲PDF）")
    @PostMapping("/sign")
    public AjaxResult sign(@Validated @RequestBody TmsCsgnContractSignReq req) {
        return success(csgnContractService.sign(req));
    }

    @PreAuthorize("@ss.hasPermi('contract:consignment:delete')")
    @Log(title = "托运合同", businessType = BusinessType.DELETE)
    @Operation(summary = "删除托运合同")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(csgnContractService.deleteCsgnContractByIds(ids));
    }

    @PreAuthorize("@ss.hasPermi('contract:consignment:export')")
    @Log(title = "托运合同", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出托运合同")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsCsgnContractQueryDTO query) {
        List<TmsCsgnContractVO> list = csgnContractService.selectCsgnContractList(query);
        ExcelUtil<TmsCsgnContractVO> util = new ExcelUtil<>(TmsCsgnContractVO.class);
        util.exportExcel(response, list, "托运合同数据");
    }
}
