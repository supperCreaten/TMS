package com.tms.system.message.controller;

import java.util.Date;
import java.util.List;
import java.util.Objects;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.tms.common.core.controller.BaseController;
import com.tms.common.core.domain.AjaxResult;
import com.tms.common.utils.SecurityUtils;
import com.tms.system.message.domain.dto.SysMessageQuery;
import com.tms.system.message.domain.vo.SysMessageVo;
import com.tms.system.message.service.ISysMessageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;

/**
 * 站内消息（司机端收件箱）
 */
@RestController
@Tag(name = "站内消息")
@RequestMapping("/message")
public class SysMessageController extends BaseController {
    @Autowired
    private ISysMessageService messageService;

    /**
     * App 司机端：我的消息分页列表
     *
     * @param query 查询条件（已读/类型/关键字）
     * @return 分页数据
     */
    @Operation(summary = "我的消息分页列表")
    @PostMapping("/myPageQuery")
    public AjaxResult myPageQuery(@RequestBody(required = false) SysMessageQuery query) {
        SysMessageQuery q = query == null ? new SysMessageQuery() : query;
        q.setUserId(SecurityUtils.getUserId());
        startPage();
        List<SysMessageVo> list = messageService.selectMessageList(q);
        return getDataTable(list);
    }

    /**
     * App 司机端：消息详情（打开后自动已读）
     *
     * @param id 消息ID
     * @return 消息详情
     */
    @Operation(summary = "我的消息详情")
    @PostMapping("/myQueryById/{id}")
    public AjaxResult myQueryById(@PathVariable("id") Long id) {
        SysMessageVo vo = messageService.selectMessageById(id);
        if (vo == null || !Objects.equals(SecurityUtils.getUserId(), vo.getUserId())) {
            return error("消息不存在");
        }
        if ("0".equals(vo.getReadFlag())) {
            messageService.markRead(id, SecurityUtils.getUserId());
            vo.setReadFlag("1");
            vo.setUnread(false);
            vo.setReadTime(new Date());
        }
        return success(vo);
    }

    /**
     * App 司机端：标记单条已读
     *
     * @param id 消息ID
     * @return 操作结果
     */
    @Operation(summary = "标记消息已读")
    @PostMapping("/read/{id}")
    public AjaxResult read(@PathVariable("id") Long id) {
        return toAjax(messageService.markRead(id, SecurityUtils.getUserId()));
    }

    /**
     * App 司机端：全部标记已读
     *
     * @return 操作结果
     */
    @Operation(summary = "全部标记已读")
    @PostMapping("/readAll")
    public AjaxResult readAll() {
        messageService.markAllRead(SecurityUtils.getUserId());
        return success();
    }

    /**
     * App 司机端：未读消息数量
     *
     * @return 未读条数
     */
    @Operation(summary = "未读消息数量")
    @GetMapping("/unreadCount")
    public AjaxResult unreadCount() {
        return success(messageService.countUnread(SecurityUtils.getUserId()));
    }
}
