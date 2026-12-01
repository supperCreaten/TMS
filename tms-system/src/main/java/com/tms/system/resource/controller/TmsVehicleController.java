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
import com.tms.system.resource.domain.dto.TmsVehicleQuery;
import com.tms.system.resource.domain.dto.TmsVehicleSaveReq;
import com.tms.system.resource.domain.vo.TmsVehicleVo;
import com.tms.system.resource.service.ITmsVehicleService;

/**
 * 车辆管理
 */
@RestController
@Tag(name = "车辆管理")
@RequestMapping("/vehicle")
public class TmsVehicleController extends BaseController {
    @Autowired
    private ITmsVehicleService vehicleService;

    /**
     * 车辆分页列表
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:list')")
    @Operation(summary = "车辆分页列表")
    @PostMapping("/pageQuery")
    public AjaxResult pageQuery(@RequestBody(required = false) TmsVehicleQuery query) {
        startPage();
        List<TmsVehicleVo> list = vehicleService.selectVehicleList(query);
        PageInfo<TmsVehicleVo> pageInfo = new PageInfo<>(list);
        return getDataTable(list, pageInfo);
    }

    /**
     * 新增车辆
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:add')")
    @Log(title = "车辆管理", businessType = BusinessType.INSERT)
    @Operation(summary = "新增车辆")
    @PostMapping("/insert")
    public AjaxResult insert(@Validated @RequestBody TmsVehicleSaveReq req) {
        if (!vehicleService.checkPlateNoUnique(req)) {
            return error("新增车辆'" + req.getPlateNo() + "'失败，车牌号码已存在");
        }
        return toAjax(vehicleService.insertVehicle(req));
    }

    /**
     * 修改车辆
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:edit')")
    @Log(title = "车辆管理", businessType = BusinessType.UPDATE, bizId = "#req.vehicleId")
    @Operation(summary = "修改车辆")
    @PostMapping("/update")
    public AjaxResult update(@Validated @RequestBody TmsVehicleSaveReq req) {
        if (req.getVehicleId() == null) {
            return error("车辆ID不能为空");
        }
        if (!vehicleService.checkPlateNoUnique(req)) {
            return error("修改车辆'" + req.getPlateNo() + "'失败，车牌号码已存在");
        }
        return toAjax(vehicleService.updateVehicle(req));
    }

    /**
     * 车辆详情
     */
    @PreAuthorize("@ss.hasAnyPermi('resource:vehicle:detail')")
    @Operation(summary = "车辆详情")
    @PostMapping("/queryById/{id}")
    public AjaxResult queryById(@PathVariable("id") Long id) {
        return success(vehicleService.selectVehicleById(id));
    }

    /**
     * 删除车辆
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:delete')")
    @Log(title = "车辆管理", businessType = BusinessType.DELETE)
    @Operation(summary = "删除车辆")
    @PostMapping("/delete")
    public AjaxResult delete(@RequestBody Long[] ids) {
        return toAjax(vehicleService.deleteVehicleByIds(ids));
    }

    /**
     * 导出车辆
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:export')")
    @Log(title = "车辆管理", businessType = BusinessType.EXPORT)
    @Operation(summary = "导出车辆")
    @PostMapping("/export")
    public void export(HttpServletResponse response, @RequestBody(required = false) TmsVehicleQuery query) {
        List<TmsVehicleVo> list = vehicleService.selectVehicleList(query);
        ExcelUtil<TmsVehicleVo> util = new ExcelUtil<>(TmsVehicleVo.class);
        util.exportExcel(response, list, "车辆数据");
    }

    /**
     * 下载导入模板
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:import')")
    @Operation(summary = "导入模板")
    @PostMapping("/importTemplate")
    public void importTemplate(HttpServletResponse response) {
        ExcelUtil<TmsVehicleVo> util = new ExcelUtil<>(TmsVehicleVo.class);
        util.importTemplateExcel(response, "车辆数据");
    }

    /**
     * 导入车辆
     */
    @PreAuthorize("@ss.hasPermi('resource:vehicle:import')")
    @Log(title = "车辆管理", businessType = BusinessType.IMPORT)
    @Operation(summary = "导入车辆")
    @PostMapping("/import")
    public AjaxResult importData(
            MultipartFile file,
            @RequestParam(value = "partialCommit", defaultValue = "false") boolean partialCommit) {
        ExcelImportCommitResult result = vehicleService.importVehicle(file, partialCommit, getUsername());
        return success(result);
    }
}
