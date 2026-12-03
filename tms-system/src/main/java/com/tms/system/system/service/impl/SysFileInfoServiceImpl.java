package com.tms.system.system.service.impl;

import org.apache.commons.io.FilenameUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import com.tms.common.config.TmsConfig;
import com.tms.common.exception.ServiceException;
import com.tms.common.utils.SecurityUtils;
import com.tms.common.utils.StringUtils;
import com.tms.common.utils.file.FileUploadUtils;
import com.tms.common.utils.file.FileUtils;
import com.tms.common.utils.file.MimeTypeUtils;
import com.tms.system.system.domain.dto.SysFileInfoSaveReq;
import com.tms.system.system.domain.vo.SysFileInfoVo;
import com.tms.system.system.mapper.SysFileInfoMapper;
import com.tms.system.system.service.ISysFileInfoService;

/**
 * 上传文件元数据 服务实现
 *
 * @author tms
 */
@Service
public class SysFileInfoServiceImpl implements ISysFileInfoService {
    private static final String REMARK_AVATAR = "user_avatar:";
    private static final String REMARK_AVATAR_FULL = "user_avatar_full:";

    @Autowired
    private SysFileInfoMapper fileInfoMapper;

    /**
     * 保存上传文件
     */
    @Override
    public SysFileInfoVo saveUploadFile(MultipartFile file, String storedPath, String url) {
        return persist(file, storedPath, url, null);
    }

    /**
     * 用户头像：落盘 + sys_file 存地址；同类型旧记录软删
     */
    @Override
    public String saveUserAvatar(Long userId, MultipartFile file, boolean full) throws Exception {
        if (userId == null) {
            throw new ServiceException("用户ID不能为空");
        }
        if (file == null || file.isEmpty()) {
            throw new ServiceException("上传文件不能为空");
        }
        String remark = avatarRemark(userId, full);
        String oldUrl = fileInfoMapper.selectLatestUrlByRemark(remark);
        fileInfoMapper.softDeleteByRemark(remark);

        String storedPath = FileUploadUtils.upload(TmsConfig.getAvatarPath(), file, MimeTypeUtils.IMAGE_EXTENSION, true);
        SysFileInfoVo saved = persist(file, storedPath, storedPath, remark);

        if (StringUtils.isNotEmpty(oldUrl)) {
            FileUtils.deleteFile(TmsConfig.getProfile() + FileUtils.stripPrefix(oldUrl));
        }
        return saved.getUrl();
    }

    @Override
    public String selectUserAvatarUrl(Long userId) {
        if (userId == null) {
            return null;
        }
        return fileInfoMapper.selectLatestUrlByRemark(avatarRemark(userId, false));
    }

    @Override
    public String selectUserFullAvatarUrl(Long userId) {
        if (userId == null) {
            return null;
        }
        return fileInfoMapper.selectLatestUrlByRemark(avatarRemark(userId, true));
    }

    /**
     * 根据ID查询文件
     */
    @Override
    public SysFileInfoVo selectFileById(Long fileId) {
        return fileInfoMapper.selectFileById(fileId);
    }

    private SysFileInfoVo persist(MultipartFile file, String storedPath, String url, String remark) {
        SysFileInfoSaveReq info = new SysFileInfoSaveReq();
        info.setOriginalFilename(file.getOriginalFilename());
        info.setFileName(storedPath);
        info.setNewFileName(FileUtils.getName(storedPath));
        info.setUrl(url);
        info.setFileSize(file.getSize());
        info.setFileType(FilenameUtils.getExtension(file.getOriginalFilename()));
        info.setContentType(StringUtils.nvl(file.getContentType(), ""));
        info.setRemark(remark);
        try {
            info.setCreateBy(SecurityUtils.getUsername());
        } catch (Exception ignored) {
            // 匿名上传等场景可无创建人
        }
        fileInfoMapper.insertFile(info);
        SysFileInfoVo saved = new SysFileInfoVo();
        saved.setFileId(info.getFileId());
        saved.setOriginalFilename(info.getOriginalFilename());
        saved.setFileName(info.getFileName());
        saved.setNewFileName(info.getNewFileName());
        saved.setUrl(info.getUrl());
        saved.setFileSize(info.getFileSize());
        saved.setFileType(info.getFileType());
        saved.setContentType(info.getContentType());
        saved.setRemark(info.getRemark());
        return saved;
    }

    private static String avatarRemark(Long userId, boolean full) {
        return (full ? REMARK_AVATAR_FULL : REMARK_AVATAR) + userId;
    }
}
