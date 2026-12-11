package com.tms.system.system.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.core.domain.model.AuthUser;
import com.tms.common.utils.SecurityUtils;
import com.tms.system.system.domain.enums.OrgType;
import com.tms.system.system.domain.vo.SysUserVo;
import com.tms.system.system.service.IOnlineStatsService;

/**
 * 在线会话监控（平台首页）
 */
@RestController
@Tag(name = "在线监控")
@RequestMapping("/monitor/online")
public class OnlineMonitorController extends BaseController
{
    @Autowired
    private IOnlineStatsService onlineStatsService;

    /**
     * 平台首页监控：当前在线 + 近 3/7 天登录 + 分时段分布。仅平台组织可访问。
     */
    @Operation(summary = "在线与登录活跃统计")
    @GetMapping("/stats")
    public AjaxResult stats()
    {
        AuthUser authUser = SecurityUtils.getLoginUser().getUser();
        String companyType = authUser instanceof SysUserVo user ? user.getCompanyType() : null;
        if (!SecurityUtils.isAdmin() && !OrgType.isPlatform(companyType))
        {
            return error("无权查看在线统计");
        }
        return success(onlineStatsService.buildMonitorStats());
    }
}
