package com.tms.system.contract.controller;

import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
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

    /**
     * 分页查询
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:list')")
    @Operation(summary = "托运合同分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsCsgnContractQueryDTO query) {
        startPage();
        List<TmsCsgnContractVO> list = csgnContractService.selectCsgnContractList(query);
        return getDataTable(list);
    }

    /**
     * 新增
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:create')")
    @Log(title = "托运合同", businessType = BusinessType.INSERT)
    @Operation(summary = "新增托运合同")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsCsgnContractSaveDTO req) {
        return toAjax(csgnContractService.insertCsgnContract(req));
    }

    /**
     * 修改
     */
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

    /**
     * 根据ID查询
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:detail')")
    @Operation(summary = "托运合同详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(csgnContractService.selectCsgnContractById(id));
    }

    /**
     * 删除
     */
    @PreAuthorize("@ss.hasPermi('contract:consignment:delete')")
    @Log(title = "托运合同", businessType = BusinessType.DELETE)
    @Operation(summary = "删除托运合同")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(csgnContractService.deleteCsgnContractByIds(ids));
    }

    /**
     * 导出
     */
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
