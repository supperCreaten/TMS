package com.tms.system.resource.controller;

import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.dto.TmsCustomerQuery;
import com.tms.system.resource.domain.dto.TmsCustomerSaveReq;
import com.tms.system.resource.domain.vo.TmsCustomerVo;
import com.tms.system.resource.service.ITmsCustomerService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/**
 * 客户管理（对齐 /api/customer）
 */
@RestController
@Tag(name = "客户管理")
@RequestMapping("/customer")
public class TmsCustomerController extends BaseController {
    @Autowired
    private ITmsCustomerService customerService;

    /**
     * 根据条件分页查询客户列表
     *
     * @param query 客户查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:list')")
    @Operation(summary = "客户分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsCustomerQuery query) {
        TmsCustomerQuery q = query == null ? new TmsCustomerQuery() : query;
        startPage();
        List<TmsCustomerVo> list = customerService.selectCustomerList(q);
        return getDataTable(list);
    }

    /**
     * 查询客户下拉选项全量列表
     *
     * @return 客户选项集合
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:customer:list,system:user:add,system:user:edit,system:role:add,system:role:edit,system:dept:add,system:dept:edit,system:post:add,system:post:edit')")
    @Operation(summary = "客户全量列表")
    @PostMapping("/allQuery")
    public AjaxResult allQuery() {
        return success(customerService.selectCustomerOptions());
    }

    /**
     * 新增客户
     *
     * @param req 客户保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:add')")
    @Log(title = "客户管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增客户")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsCustomerSaveReq req) {
        if (!customerService.checkCustomerNameUnique(req)) {
            return error("新增客户'" + req.getCustomerName() + "'失败，客户名称已存在");
        }
        return toAjax(customerService.insertCustomer(req));
    }

    /**
     * 修改客户
     *
     * @param req 客户保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:edit')")
    @Log(title = "客户管理", businessType = BusinessType.UPDATE, bizId = "#req.customerId")
    @Operation(summary = "修改客户")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsCustomerSaveReq req) {
        if (req.getCustomerId() == null) {
            return error("客户ID不能为空");
        }
        if (!customerService.checkCustomerNameUnique(req)) {
            return error("修改客户'" + req.getCustomerName() + "'失败，客户名称已存在");
        }
        return toAjax(customerService.updateCustomer(req));
    }

    /**
     * 根据客户编号查询客户详情
     *
     * @param id 客户编号
     * @return 客户详情信息
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:detail')")
    @Operation(summary = "客户详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(customerService.selectCustomerById(id));
    }

    /**
     * 批量删除客户
     *
     * @param ids 客户编号数组
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:delete')")
    @Log(title = "客户管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除客户")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(customerService.deleteCustomerByIds(ids));
    }

    /**
     * 按查询条件导出客户 Excel
     *
     * @param response HTTP 响应
     * @param query 客户查询条件
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:export')")
    @Log(title = "客户管理", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出客户")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsCustomerQuery query) {
        List<TmsCustomerVo> list = customerService.selectCustomerList(query);
        ExcelUtil<TmsCustomerVo> util = new ExcelUtil<>(TmsCustomerVo.class);
        util.exportExcel(response, list, "客户数据");
    }

    /**
     * 下载客户数据导入模板
     *
     * @param response HTTP 响应
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:import')")
    @Operation(summary = "导入模板")
    @PostMapping("/importTemplate")
    public void importTemplate(HttpServletResponse response) {
        ExcelUtil<TmsCustomerVo> util = new ExcelUtil<>(TmsCustomerVo.class);
        util.importTemplateExcel(response, "客户数据");
    }

    /**
     * 从 Excel 导入客户数据
     *
     * @param file 导入文件
     * @param partialCommit 是否部分提交（校验通过行仍入库）
     * @return 导入结果
     */
    @PreAuthorize("@ss.hasPermi('resource:customer:import')")
    @Log(title = "客户管理", businessType = BusinessType.IMPORT)
    @Operation(summary = "导入客户")
    @PostMapping("/import")
    public AjaxResult importData(
            MultipartFile file,
            @RequestParam(value = "partialCommit", defaultValue = "false") boolean partialCommit) {
        ExcelImportCommitResult result = customerService.importCustomer(file, partialCommit, getUsername());
        return success(result);
    }
}