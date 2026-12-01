package com.tms.system.resource.controller;

import java.util.List;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import com.github.pagehelper.PageInfo;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.tms.common.annotation.Log;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.enums.BusinessType;
import com.tms.common.utils.poi.ExcelImportCommitResult;
import com.tms.common.utils.poi.ExcelUtil;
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
     * 司机分页列表
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:list')")
    @Operation(summary = "司机分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsDriverQuery query) {
        startPage();
        List<TmsDriverVo> list = driverService.selectDriverList(query);
        PageInfo<TmsDriverVo> pageInfo = new PageInfo<>(list);
        return getDataTable(list, pageInfo);
    }

    /**
     * 新增司机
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
     * 司机详情
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:driver:detail')")
    @Operation(summary = "司机详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(driverService.selectDriverById(id));
    }

    /**
     * 删除司机
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:delete')")
    @Log(title = "司机管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除司机")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(driverService.deleteDriverByIds(ids));
    }

    /**
     * 导出司机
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
     * 下载导入模板
     */
    @PreAuthorize("@ss.hasPermi('resource:driver:import')")
    @Operation(summary = "导入模板")
    @PostMapping("/importTemplate")
    public void importTemplate(HttpServletResponse response) {
        ExcelUtil<TmsDriverVo> util = new ExcelUtil<>(TmsDriverVo.class);
        util.importTemplateExcel(response, "司机数据");
    }

    /**
     * 导入司机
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
