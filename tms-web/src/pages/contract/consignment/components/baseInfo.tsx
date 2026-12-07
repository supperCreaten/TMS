import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import { FormConfig } from "@/interface"
import { useEffect } from "react"
import { DatePicker, Form } from "tdesign-react"

export default function BaseInfo() {
  const [form] = Form.useForm()
  const formConfig: FormConfig[] = [
    { name: "contractNo", label: "合同编号", component: <InputText disabled /> },
    { name: "contractName", label: "合同名称", component: <InputText disabled /> },
    { name: "orderNo", label: "关联订单号", component: <InputText disabled /> },
    { name: "partyA", label: "甲方", component: <InputText disabled /> },
    { name: "partyB", label: "乙方", component: <InputText disabled /> },
    { name: "contractAmount", label: "合同金额", component: <InputText disabled suffix="元" /> },
    { name: "customerQuote", label: "客户报价", component: <InputText disabled suffix="元" /> },
    {
      name: "contractStartTime",
      label: "合同开始时间",
      component: <DatePicker disabled format="YYYY-MM-DD" valueType="YYYY-MM-DD" className="w-full" />,
    },
    {
      name: "contractEndTime",
      label: "合同结束时间",
      component: <DatePicker disabled format="YYYY-MM-DD" valueType="YYYY-MM-DD" className="w-full" />,
    },
    {
      name: "remark",
      label: "备注",
      component: <InputText textarea disabled autosize={{ minRows: 2, maxRows: 4 }} />,
    },
  ]
  useEffect(() => {
    // const getContractInfo = async () => {
    //   const data = await
    // }
    // getContractInfo()
  }, [])
  return <BasicForm form={form} formConfig={formConfig} />
}
