package com.tms.system.resource.controller;

import java.util.List;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelUtil;
import com.tms.system.resource.domain.dto.TmsDriverCertAuditReq;
import com.tms.system.resource.domain.dto.TmsDriverCertSubmitReq;
import com.tms.system.resource.domain.dto.TmsDriverQuery;
import com.tms.system.resource.domain.dto.TmsDriverSaveReq;
import com.tms.system.resource.domain.vo.TmsDriverVo;
import com.tms.system.resource.service.ITmsDriverService;

/**
 * 司机管理
 */
@RestController
@Tag(name = "司机管理")
@RequestMapping("/driver")
public class TmsDriverController extends BaseController {
    @Autowired
    private ITmsDriverService driverService;

    /**
     * App 司机端：当前登录用户绑定的司机档案
     *
     * @return 司机档案
     */
    @Operation(summary = "我的司机档案")
    @GetMapping("/myProfile")
    public AjaxResult myProfile() {
        TmsDriverVo driver = driverService.resolveCurrentDriver();
        if (driver == null) {
            return error("未绑定司机档案");
        }
        return success(driver);
    }

    /**
     * App 社会司机：提交资质认证（证件 + 车辆）
     *
     * @param req 认证资料
     * @return 操作结果
     */
    @Log(title = "司机资质认证", businessType = BusinessType.UPDATE)
    @Operation(summary = "提交资质认证")
    @PostMapping("/cert/submit")
    public AjaxResult submitCert(@Validated @RequestBody TmsDriverCertSubmitReq req) {
        driverService.submitCert(req);
        return success();
    }

    /**
     * 后台：资质认证审核通过
     *
     * @param id 司机ID
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:edit')")
    @Log(title = "司机资质审核通过", businessType = BusinessType.UPDATE, bizId = "#id")
    @Operation(summary = "资质认证通过")
    @PostMapping("/cert/approve/{id}")
    public AjaxResult approveCert(@PathVariable("id") Long id) {
        driverService.approveCert(id);
        return success();
    }

    /**
     * 后台：资质认证驳回
     *
     * @param req 含司机ID与驳回原因
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:edit')")
    @Log(title = "司机资质审核驳回", businessType = BusinessType.UPDATE, bizId = "#req.driverId")
    @Operation(summary = "资质认证驳回")
    @PostMapping("/cert/reject")
    public AjaxResult rejectCert(@RequestBody TmsDriverCertAuditReq req) {
        driverService.rejectCert(req);
        return success();
    }

    /**
     * 根据条件分页查询司机列表
     *
     * @param query 司机查询条件
     * @return 分页数据
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:list')")
    @Operation(summary = "司机分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsDriverQuery query) {
        TmsDriverQuery q = query == null ? new TmsDriverQuery() : query;
        startPage();
        List<TmsDriverVo> list = driverService.selectDriverList(q);
        return getDataTable(list);
    }

    /**
     * 新增司机
     *
     * @param req 司机保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:add')")
    @Log(title = "司机管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增司机")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsDriverSaveReq req) {
        if (!driverService.checkPhoneUnique(req)) {
            return error("新增司机'" + req.getDriverName() + "'失败，手机号已存在");
        }
        if (!driverService.checkIdCardUnique(req)) {
            return error("新增司机'" + req.getDriverName() + "'失败，身份证号已存在");
        }
        return toAjax(driverService.insertDriver(req));
    }

    /**
     * 修改司机
     *
     * @param req 司机保存信息
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:edit')")
    @Log(title = "司机管理", businessType = BusinessType.UPDATE, bizId = "#req.driverId")
    @Operation(summary = "修改司机")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsDriverSaveReq req) {
        if (req.getDriverId() == null) {
            return error("司机ID不能为空");
        }
        if (!driverService.checkPhoneUnique(req)) {
            return error("修改司机'" + req.getDriverName() + "'失败，手机号已存在");
        }
        if (!driverService.checkIdCardUnique(req)) {
            return error("修改司机'" + req.getDriverName() + "'失败，身份证号已存在");
        }
        return toAjax(driverService.updateDriver(req));
    }

    /**
     * 根据司机编号查询司机详情
     *
     * @param id 司机编号
     * @return 司机详情信息
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:detail')")
    @Operation(summary = "司机详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(driverService.selectDriverById(id));
    }

    /**
     * 批量删除司机
     *
     * @param ids 司机编号数组
     * @return 操作结果
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:delete')")
    @Log(title = "司机管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除司机")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(driverService.deleteDriverByIds(ids));
    }

    /**
     * 按查询条件导出司机 Excel
     *
     * @param response HTTP 响应
     * @param query 司机查询条件
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:export')")
    @Log(title = "司机管理", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出司机")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsDriverQuery query) {
        List<TmsDriverVo> list = driverService.selectDriverList(query);
        ExcelUtil<TmsDriverVo> util = new ExcelUtil<>(TmsDriverVo.class);
        util.exportExcel(response, list, "司机数据");
    }

    /**
     * 下载司机数据导入模板
     *
     * @param response HTTP 响应
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:import')")
    @Operation(summary = "导入模板")
    @PostMapping("/importTemplate")
    public void importTemplate(HttpServletResponse response) {
        ExcelUtil<TmsDriverVo> util = new ExcelUtil<>(TmsDriverVo.class);
        util.importTemplateExcel(response, "司机数据");
    }

    /**
     * 从 Excel 导入司机数据
     *
     * @param file 导入文件
     * @param partialCommit 是否部分提交（校验通过行仍入库）
     * @return 导入结果
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:import')")
    @Log(title = "司机管理", businessType = BusinessType.IMPORT)
    @Operation(summary = "导入司机")
    @PostMapping("/import")
    public AjaxResult importData(
            MultipartFile file,
            @RequestParam(value = "partialCommit", defaultValue = "false") boolean partialCommit) {
        ExcelImportCommitResult result = driverService.importDriver(file, partialCommit, getUsername());
        return success(result);
    }
}