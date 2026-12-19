import { getCsgnContractSignDetail, previewCsgnContractPdf, signCsgnContract } from "@/api/contract"
import BasicDescriptions from "@/components/BasicDescriptions"
import ContentSection from "@/components/ContentSection"
import SignaturePad, { type SignaturePadHandle } from "@/components/SignaturePad"
import type { BasicDescriptionsItem, OrderCargoItem } from "@/interface"
import type { ConsignmentSignDetail } from "@/interface/contract/consignment"
import { selectUserScope } from "@/store/modules/user"
import { CARRIER, CUSTOMER } from "@/utils/enum/company"
import { resolvePublicUrl } from "@/utils/image/publicUrl"
import { showMessage } from "@/utils/methods"
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { useSelector } from "react-redux"
import { useSearchParams } from "react-router-dom"
import {
  Button,
  Dialog,
  Table,
  Tag,
  Upload,
  type PrimaryTableCol,
  type UploadFile,
  type UploadProps,
} from "tdesign-react"
import { ContractStatus, getContractStatusLabel } from "../constants"

/** 货物表行：业务字段 + 本地稳定 rowKey */
type CargoTableRow = OrderCargoItem & { id: string }

/**
 * 左侧区块标题（不用 LayoutTitle/Card，避免 overflow-hidden 在 flex 里把内容裁没）。
 */
function SignSection(props: { title: string; children: ReactNode }) {
  const { title, children } = props
  return (
    <section className="shrink-0">
      <div className="mb-2 flex items-center gap-2 px-1">
        <span className="h-4 w-0.75 shrink-0 rounded-sm bg-td-brand" aria-hidden />
        <span className="text-sm font-semibold text-gray-900">{title}</span>
      </div>
      <div className="px-1">{children}</div>
    </section>
  )
}

/**
 * 托运合同签署页：左侧摘要 + 右侧 PDF（紧凑双栏）。
 * 串行拉详情再拉 PDF：详情可能首次落库 PDF，避免与预览并行导致重复渲染。
 */
export default function ContractSignPage() {
  const [searchParams] = useSearchParams()
  const contractId = searchParams.get("id") ?? ""
  const { companyType } = useSelector(selectUserScope)
  const [detail, setDetail] = useState<ConsignmentSignDetail | null>(null)
  const [loading, setLoading] = useState(false)
  /** iframe 用的 object URL（非服务端 pdfUrl 直链） */
  const [pdfUrl, setPdfUrl] = useState<string>()
  const [signOpen, setSignOpen] = useState(false)
  const [signParty, setSignParty] = useState<"A" | "B">("A")
  const [submitting, setSubmitting] = useState(false)
  const [sealBase64, setSealBase64] = useState<string>()
  const padRef = useRef<SignaturePadHandle | null>(null)
  const pdfObjectUrlRef = useRef<string | null>(null)

  /** 释放上一份 PDF object URL，避免泄漏 */
  const revokePdfObjectUrl = useCallback(() => {
    if (pdfObjectUrlRef.current) {
      URL.revokeObjectURL(pdfObjectUrlRef.current)
      pdfObjectUrlRef.current = null
    }
  }, [])

  /**
   * 拉取 PDF blob 并转为 object URL。
   * @remarks 业务错误时后端仍可能返回 JSON blob，需按 MIME 分支处理
   */
  const loadPdf = useCallback(async () => {
    if (!contractId) return
    const raw = await previewCsgnContractPdf(contractId)
    if (!raw) {
      showMessage("PDF 加载失败")
      return
    }
    if (raw?.type?.includes("application/json")) {
      const text = await raw?.text?.()
      try {
        const body = JSON.parse(text ?? "") as { msg?: string }
        showMessage(body?.msg ?? "PDF 加载失败")
      } catch {
        showMessage("PDF 加载失败")
      }
      return
    }
    const pdfBlob = raw?.type === "application/pdf" ? raw : new Blob([raw], { type: "application/pdf" })
    const objectUrl = URL.createObjectURL(pdfBlob)
    revokePdfObjectUrl()
    pdfObjectUrlRef.current = objectUrl
    setPdfUrl(objectUrl)
  }, [contractId, revokePdfObjectUrl])

  /** 加载签署聚合详情（摘要 / 货物 / 权限） */
  const loadDetail = useCallback(async () => {
    if (!contractId) return
    setLoading(true)
    try {
      const data = await getCsgnContractSignDetail(contractId)
      setDetail(data ?? null)
    } finally {
      setLoading(false)
    }
  }, [contractId])

  /** 先详情后 PDF，保证首次生成与预览读盘顺序正确 */
  const refreshAll = useCallback(async () => {
    await loadDetail()
    await loadPdf()
  }, [loadDetail, loadPdf])

  useEffect(() => {
    void refreshAll()
    return () => {
      revokePdfObjectUrl()
      setPdfUrl(undefined)
    }
  }, [refreshAll, revokePdfObjectUrl])

  /**
   * 货物行由 detail 派生，直接喂给 Table，避免 BasicTable ref.setTableData 时序空表。
   */
  const cargoRows = useMemo<CargoTableRow[]>(() => {
    if (!detail?.cargoList?.length) return []
    return (detail?.cargoList ?? []).map((item, index) => ({
      ...item,
      id: `${item?.cargoId ?? item?.id ?? index}`,
    }))
  }, [detail])

  /**
   * 按钮显隐按登录组织类型：
   * 客户签甲方、承运商签乙方；已签或已完结不再展示
   */
  const canSignA =
    !!detail &&
    !detail.partyASigned &&
    detail.contractStatus !== ContractStatus.Signed &&
    companyType === CUSTOMER
  const canSignB =
    !!detail &&
    !detail.partyBSigned &&
    detail.contractStatus !== ContractStatus.Signed &&
    companyType === CARRIER

  /**
   * 打开签署弹窗并重置笔迹/印章。
   * @param party A 甲方 / B 乙方
   */
  const openSign = (party: "A" | "B") => {
    setSignParty(party)
    setSealBase64(undefined)
    padRef.current?.clear()
    setSignOpen(true)
  }

  /** 合同信息描述项（关闭全局 ellipsis，避免窄栏把内容裁成空白） */
  const baseItems = useMemo<BasicDescriptionsItem[]>(() => {
    if (!detail) return []
    return [
      { label: "合同编号", content: detail?.contractNo || "-" },
      { label: "合同名称", content: detail?.contractName || "-" },
      {
        label: "状态",
        content: (
          <Tag
            theme={detail?.contractStatus === ContractStatus.Signed ? "success" : "warning"}
            variant="light"
            size="small"
          >
            {getContractStatusLabel(detail?.contractStatus)}
          </Tag>
        ),
      },
      { label: "关联订单", content: detail?.orderNo || "-" },
      { label: "合同金额", content: detail?.contractAmount != null ? `${detail.contractAmount} 元` : "-" },
      {
        label: "客户报价",
        content: detail?.customerQuote != null ? `${detail.customerQuote} 元` : "-",
      },
      { label: "甲方", content: detail?.partyA || "-" },
      { label: "乙方", content: detail?.partyB || "-" },
      {
        label: "运输线路",
        content: `${detail?.originText || "-"} → ${detail?.destinationText || "-"}`,
      },
      {
        label: "有效期",
        content: `${detail?.contractStartTime || "-"} ~ ${detail?.contractEndTime || "-"}`,
      },
      { label: "备注", content: detail?.remark || "-", span: 2 },
    ]
  }, [detail])

  const cargoColumns = useMemo<PrimaryTableCol<CargoTableRow>[]>(
    () => [
      { title: "序号", colKey: "index", width: 56, cell: ({ rowIndex }) => rowIndex + 1 },
      { title: "货物名称", colKey: "cargoName", ellipsis: true },
      { title: "货物类型", colKey: "cargoTypeText", width: 100, ellipsis: true },
      {
        title: "数量",
        colKey: "quantity",
        width: 110,
        cell: ({ row }) =>
          `${row.quantity ?? "-"}${row.unitText || row.unit ? ` ${row.unitText || row.unit}` : ""}`,
      },
      { title: "重量(kg)", colKey: "weight", width: 90 },
    ],
    [],
  )

  /**
   * 本地印章转 data URL。
   * @param file 印章文件
   * @returns data URL 字符串
   */
  const fileToBase64 = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(`${reader.result ?? ""}`)
      reader.onerror = () => reject(new Error("读取印章失败"))
      reader.readAsDataURL(file)
    })

  /** Upload 自定义：印章不落服务端，仅内存 base64 随签署一并提交 */
  const sealUploadMethod: UploadProps["requestMethod"] = async (file) => {
    const raw = (file as UploadFile).raw
    if (!raw) return { status: "fail", error: "文件无效", response: {} }
    try {
      const b64 = await fileToBase64(raw)
      setSealBase64(b64)
      return { status: "success", response: { url: b64 } }
    } catch {
      return { status: "fail", error: "上传失败", response: {} }
    }
  }

  /** 提交当前弹窗方的签署，成功后刷新详情与 PDF */
  const submitSign = async () => {
    if (!detail?.id) return
    if (!padRef.current || padRef.current.isEmpty()) {
      showMessage("请先完成手写签名")
      return
    }
    setSubmitting(true)
    try {
      const signatureBase64 = padRef.current.toDataURL("image/png")
      await signCsgnContract({
        contractId: detail.id,
        party: signParty,
        signatureBase64,
        sealBase64: signParty === "B" ? sealBase64 : undefined,
      })
      showMessage("签署成功", "success")
      setSignOpen(false)
      await refreshAll()
    } finally {
      setSubmitting(false)
    }
  }

  if (!contractId) {
    return (
      <ContentSection>
        <ContentSection.Content>缺少合同 ID</ContentSection.Content>
      </ContentSection>
    )
  }

  return (
    <>
      <ContentSection loading={loading} isContentFullCard={false} contentScroll={false}>
        <ContentSection.Header>
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="truncate text-lg font-semibold text-gray-900">
                {detail?.contractName || "合同签署"}
              </div>
              <div className="mt-1 truncate text-sm text-gray-500">
                {detail?.contractNo || "-"}
                {detail?.evidenceNo ? ` · 存证 ${detail.evidenceNo}` : ""}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" loading={loading} onClick={() => void refreshAll()}>
                刷新
              </Button>
              {canSignA ? (
                <Button theme="primary" onClick={() => openSign("A")}>
                  甲方签署
                </Button>
              ) : null}
              {canSignB ? (
                <Button theme="primary" onClick={() => openSign("B")}>
                  乙方签署
                </Button>
              ) : null}
            </div>
          </div>
        </ContentSection.Header>

        <ContentSection.Content>
          <div className="grid h-full min-h-0 grid-cols-1 gap-4 p-4 xl:grid-cols-[minmax(440px,42%)_minmax(0,1fr)]">
            {/* 左侧：区块 shrink-0，高度不够时整列滚动 */}
            <div className="flex min-h-0 flex-col gap-5 overflow-y-auto overscroll-contain xl:max-h-full">
              <SignSection title="合同信息">
                {detail ? (
                  <BasicDescriptions items={baseItems} column={2} labelWidth={88} ellipsis={false} />
                ) : (
                  <div className="py-6 text-sm text-gray-400">合同信息加载中…</div>
                )}
              </SignSection>

              <SignSection title="货物信息">
                <Table<CargoTableRow>
                  rowKey="id"
                  columns={cargoColumns}
                  data={cargoRows}
                  bordered
                  size="small"
                  maxHeight={260}
                  empty={<span className="text-gray-400">暂无货物明细</span>}
                />
              </SignSection>

              <SignSection title="签署状态">
                <div className="grid grid-cols-1 gap-3 pb-2">
                  <SignPartyCard
                    title={`甲方：${detail?.partyA ?? "-"}`}
                    signed={!!detail?.partyASigned}
                    signBy={detail?.partyASign?.signBy}
                    signTime={detail?.partyASign?.signTime}
                    signUrl={detail?.partyASign?.signUrl}
                    canSign={canSignA}
                    onSign={() => openSign("A")}
                  />
                  <SignPartyCard
                    title={`乙方：${detail?.partyB ?? "-"}`}
                    signed={!!detail?.partyBSigned}
                    signBy={detail?.partyBSign?.signBy}
                    signTime={detail?.partyBSign?.signTime}
                    signUrl={detail?.partyBSign?.signUrl}
                    sealUrl={detail?.partyBSign?.sealUrl}
                    canSign={canSignB}
                    onSign={() => openSign("B")}
                  />
                </div>
              </SignSection>
            </div>

            {/* 右侧：PDF 预览 */}
            <div className="flex min-h-120 flex-col overflow-hidden rounded-md border border-gray-200 bg-white xl:min-h-0">
              <div className="shrink-0 border-b border-gray-100 px-4 py-2.5 text-sm font-medium text-gray-700">
                合同 PDF 预览
              </div>
              <div className="min-h-0 flex-1">
                {pdfUrl ? (
                  <iframe title="货物托运合同" src={pdfUrl} className="h-full w-full border-0" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm text-gray-400">PDF 加载中…</div>
                )}
              </div>
            </div>
          </div>
        </ContentSection.Content>
      </ContentSection>

      {/* Dialog 必须放在 ContentSection 外：ContentSection 只渲染 Header/Content/Footer 插槽 */}
      <Dialog
        header={signParty === "A" ? "甲方电子签署" : "乙方电子签署"}
        visible={signOpen}
        onClose={() => setSignOpen(false)}
        confirmBtn={{ content: "确认签署", loading: submitting }}
        onConfirm={() => void submitSign()}
        width={560}
        destroyOnClose
      >
        <div className="space-y-3">
          <div className="text-sm text-gray-600">
            请在下方区域手写签名{signParty === "B" ? "，并可上传电子章" : ""}。
          </div>
          <SignaturePad padRef={padRef} height={160} />
          {signParty === "B" ? (
            <div>
              <div className="mb-1 text-sm">电子章（可选，PNG）</div>
              <Upload
                theme="image"
                accept=".png,.jpg,.jpeg"
                requestMethod={sealUploadMethod}
                showUploadProgress={false}
                files={sealBase64 ? [{ name: "seal", url: sealBase64, status: "success" }] : []}
                onRemove={() => setSealBase64(undefined)}
              />
            </div>
          ) : null}
        </div>
      </Dialog>
    </>
  )
}

type SignPartyCardProps = {
  /** 卡片标题，如「甲方：xxx」 */
  title: string
  /** 是否已签署 */
  signed: boolean
  /** 签署人 */
  signBy?: string
  /** 签署时间 */
  signTime?: string
  /** 签名图访问路径 */
  signUrl?: string
  /** 电子章访问路径（乙方） */
  sealUrl?: string
  /** 当前用户是否可对该方发起签署 */
  canSign?: boolean
  /** 点击「去签署」 */
  onSign?: () => void
}

/** 单方签署状态卡片 */
function SignPartyCard(props: SignPartyCardProps) {
  const { title, signed, signBy, signTime, signUrl, sealUrl, canSign, onSign } = props
  return (
    <div className="rounded-md border border-gray-200 p-3">
      <div className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0 break-all text-sm font-medium leading-5">{title}</div>
        <Tag theme={signed ? "success" : "default"} variant="light" size="small" className="shrink-0">
          {signed ? "已签署" : "待签署"}
        </Tag>
      </div>
      <div className="mb-2 space-y-0.5 text-xs leading-5 text-gray-500">
        <div>签署人：{signBy || "-"}</div>
        <div>签署时间：{signTime || "-"}</div>
      </div>
      <div className="rounded border border-dashed border-gray-300 bg-gray-50 px-3 py-3">
        <div className="flex min-h-16 flex-wrap items-center gap-3">
          {signUrl ? (
            <img src={resolvePublicUrl(signUrl)} alt="签名" className="max-h-16 max-w-full object-contain" />
          ) : (
            <span className="text-sm leading-6 text-gray-400">待签署 / 请完成电子签名</span>
          )}
          {sealUrl ? (
            <img src={resolvePublicUrl(sealUrl)} alt="电子章" className="h-14 w-14 object-contain" />
          ) : null}
        </div>
        {canSign ? (
          <div className="mt-3">
            <Button theme="primary" size="small" onClick={onSign}>
              去签署
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
