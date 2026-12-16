/*
* [官方]
* name：当前列code，唯一id同表不重复。用于指定表的主键id、指定自定义槽等功能
* required（可选）：使用visible-columns属性后，该列仍然显示
* label：实际显示在雇员界面该行的文字
* align（可选，默认 'right' ）：当前列框中数据的校准位置
* field：绑定数据字段，一般和name相同
*
* [自定义]
* labelKey（可选）：i18n 键（en.json / zh.json 的 table 分区），有就按当前语言显示（切换语言即时生效），label 只作兜底
* sortableLite：（可选，默认false）是否支持排序（重写官方逻辑）
* cardShowLabel（可选，默认true）：卡片方式显示时，是否展示该列label
* cardSite（可选，默认 'content' ）：卡片方式显示时，该字段在卡片的位置，
*      可选项：content, title, subscript, footerRight, footerLeft, footerMiddle
* type（可选，默认 'default'）：该列渲染方式，
*      可选项：default, point, iconWithColor, image, multiRow, text
* iconSite（可选项，默认 'start'）：type=iconWithColor有效，可选项：start, end
* imageSize（可选项，默认无限制）
* maxWidth（可选项，默认 '20rem'）：type=text 有效，长文本最大宽度（渲染换行符、超宽自动折行）
*/

import {ComplexTableColumnTypeEnum} from "@/constants/enums/table.js";

const tableBookCol = [
    {
        name: 'id',
        field: 'id',
        label: '预约编号',
        labelKey: 'table.book.col.id',
        align: 'center',
    },
    {
        name: 'name',
        field: 'name',
        label: '客户名称',
        labelKey: 'table.book.col.name',
        align: 'center',
    },
    {
        name: 'phone',
        field: 'phone',
        label: '客户手机号',
        labelKey: 'table.book.col.phone',
        align: 'center',
    },
    {
        name: 'mail',
        field: 'mail',
        label: '客户邮箱',
        labelKey: 'table.book.col.mail',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'bookingTime',
        field: 'bookingTime',
        label: '预约时间',
        labelKey: 'table.book.col.bookingTime',
        align: 'center',
    },
    {
        name: 'bookProjectNames',
        field: 'bookProjectNames',
        label: '预约项目',
        labelKey: 'table.book.col.bookProjectNames',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
    {
        name: 'sourceName',
        field: 'sourceName',
        label: '预约来源',
        labelKey: 'table.book.col.sourceName',
        align: 'center',
    },
    {
        // 推荐码（客户端落地页 ?ref= 带来的，下单时记在单上）：默认不显示，在「列可见性调整」里勾选
        name: 'referralCode',
        field: 'referralCode',
        label: '推荐码',
        labelKey: 'table.book.col.referralCode',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'statusName',
        field: 'statusName',
        label: '预约状态',
        labelKey: 'table.book.col.statusName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        name: 'staffName',
        field: 'staffName',
        label: '服务人员',
        labelKey: 'table.book.col.staffName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.POINT,
    },
    {
        name: 'preferredStaffName',
        field: 'preferredStaffName',
        label: '偏好员工',
        labelKey: 'table.book.col.preferredStaffName',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'specialRemarks',
        field: 'specialRemarks',
        label: '特殊备注',
        labelKey: 'table.book.col.specialRemarks',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
    {
        // 顾客备注（本站 / 电话 AI / 数字人前台写入，管理端只读）
        name: 'customerRemark',
        field: 'customerRemarkDisplay',
        label: '顾客备注',
        labelKey: 'table.book.col.customerRemark',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'remark',
        field: 'remarkDisplay',
        label: '店员备注',
        labelKey: 'table.book.col.remark',
        align: 'center',
    },
    {
        name: 'createTime',
        field: 'createTime',
        label: '创建时间',
        labelKey: 'table.book.col.createTime',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'operation',
        field: 'operation',
        label: '操作',
        labelKey: 'table.book.col.operation',
        align: 'center',
    },
]

/**
 * [官方]
 * tableColumns：列配置
 * tableKey：表单唯一键
 * selectType：行选择类型，可选项：none, single, multiple
 *
 * [自定义]
 * showFullSize：默认false，支持表格全屏
 * showTableSetting：默认false，支持自定义显示列
 */
export const tableBook = {
    tableColumns: tableBookCol,
    tableKey: "id",
    selectType: 'none',
    showFullSize: true,
    showTableSetting: true,
}

/**
 * 当 tableColumns 包含 operation 属性生效
 * [自定义]
 * label：展示在操作列的操作文字内容
 * condition：出现条件，比如出现条件为 'cod', 那么只有在该行数据 thisData.cod 判断为 true 的时候才会显示
 * name：在雇员点击时候，会将该字段值传回，用于确定哪个label被点击
 * color: 按钮颜色
 */
export const tableBookOperation = [
    {
        label: '详情',
        labelKey: 'table.book.op.detail',
        condition: 'detailOp',
        name: 'detail',
    },
    {
        label: '编辑',
        labelKey: 'table.book.op.update',
        condition: 'updateOp',
        name: 'update',
    },
    {
        label: '复制',
        labelKey: 'table.book.op.copy',
        condition: 'copyOp',
        name: 'copy',
    },
    {
        label: '配置分配',
        labelKey: 'table.book.op.assign',
        condition: 'configAssignOp',
        name: 'assign',
    },
    {
        label: '自动分配',
        labelKey: 'table.book.op.autoAssign',
        condition: 'autoAssignOp',
        name: 'autoAssign',
    },
    {
        label: '取消预约',
        labelKey: 'table.book.op.delete',
        condition: 'deleteOp',
        name: 'delete',
        color: 'rgb(var(--negative))',
    },
]


// 办卡信息（充值记录查询）：按手机号归并的行，姓名/预约历史/充值明细/消费明细按行展示（MULTI_ROW 按逗号拆行）
const tableCardInfoCol = [
    {
        name: 'phone',
        field: 'phone',
        label: '手机号',
        labelKey: 'table.card_info.col.phone',
        align: 'center',
    },
    {
        name: 'names',
        field: 'names',
        label: '用户名称列表',
        labelKey: 'table.card_info.col.names',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
    {
        name: 'bookLines',
        field: 'bookLines',
        label: '历史预约数据列表',
        labelKey: 'table.card_info.col.bookLines',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
    {
        // 当前筛选区间内按交易类型聚合：充值累加、退款扣减；消费不计入（明细见「消费数据列表」列）
        name: 'totalRecharge',
        field: 'totalRecharge',
        label: '总充值金额',
        labelKey: 'table.card_info.col.totalRecharge',
        align: 'center',
    },
    {
        // 充值/退款流水（不含消费，消费见下一列）
        name: 'rechargeLines',
        field: 'rechargeLines',
        label: '充值数据列表',
        labelKey: 'table.card_info.col.rechargeLines',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
    {
        // 消费流水（第三方 changeType=consume）：单列展示，不计入总充值金额
        name: 'consumeLines',
        field: 'consumeLines',
        label: '消费数据列表',
        labelKey: 'table.card_info.col.consumeLines',
        align: 'center',
        type: ComplexTableColumnTypeEnum.MULTI_ROW,
    },
]

export const tableCardInfo = {
    tableColumns: tableCardInfoCol,
    tableKey: "phone",
    selectType: 'none',
    showFullSize: true,
    showTableSetting: true,
    // 无分页：一次性全量展示（隐藏单页容量与分页器，保留总条数/列设置/全屏）
    noPagination: true,
}


// 客户反馈（服务评价）：列表中匿名行的 预约ID/服务雇员名称 由后端脱敏为空（前端同样不展示、不可点击）；
// 提交时间为展示口径（匿名=延迟后的出现时间），所有行都有值。行内「详情」不受匿名限制（走反馈域独立权限）
const tableFeedbackCol = [
    {
        name: 'id',
        field: 'id',
        label: '反馈编号',
        labelKey: 'table.feedback.col.id',
        align: 'center',
    },
    {
        // 门店名称：匿名行也展示（门店粒度不定位提交人，运营需知道反馈针对哪家门店）
        name: 'storeName',
        field: 'storeName',
        label: '门店名称',
        labelKey: 'table.feedback.col.storeName',
        align: 'center',
    },
    {
        // 非匿名可点击查看预约详情
        name: 'bookId',
        field: 'bookId',
        label: '预约编号',
        labelKey: 'table.feedback.col.bookId',
        align: 'center',
        type: ComplexTableColumnTypeEnum.POINT,
    },
    {
        // 非匿名可点击查看雇员详情
        name: 'staffName',
        field: 'staffName',
        label: '服务雇员名称',
        labelKey: 'table.feedback.col.staffName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.POINT,
    },
    {
        name: 'scoreShow',
        field: 'scoreShow',
        label: '客户评分',
        labelKey: 'table.feedback.col.scoreShow',
        align: 'center',
    },
    {
        // 长文本：渲染客户换行、限宽 30rem
        name: 'content',
        field: 'content',
        label: '客户评价',
        labelKey: 'table.feedback.col.content',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '30rem',
    },
    {
        name: 'handleStatusName',
        field: 'handleStatusName',
        label: '反馈状态',
        labelKey: 'table.feedback.col.handleStatusName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        // 运营备注：长文本渲染换行、限宽 20rem；经「编辑备注」操作维护
        name: 'remark',
        field: 'remark',
        label: '备注',
        labelKey: 'table.feedback.col.remark',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
    },
    {
        name: 'createTime',
        field: 'createTime',
        label: '提交时间',
        labelKey: 'table.feedback.col.createTime',
        align: 'center',
    },
    {
        name: 'operation',
        field: 'operation',
        label: '操作',
        labelKey: 'table.feedback.col.operation',
        align: 'center',
    },
]

export const tableFeedback = {
    tableColumns: tableFeedbackCol,
    tableKey: "id",
    selectType: 'none',
    showFullSize: true,
    showTableSetting: true,
}

export const tableFeedbackOperation = [
    {
        label: '详情',
        labelKey: 'table.feedback.op.showBookDetail',
        condition: 'detailOp',
        name: 'showBookDetail',
    },
    {
        label: '编辑备注',
        labelKey: 'table.feedback.op.editRemark',
        condition: 'remarkOp',
        name: 'editRemark',
    },
    {
        label: '标记已处理',
        labelKey: 'table.feedback.op.markHandled',
        condition: 'handledOp',
        name: 'markHandled',
    },
    {
        label: '无需处理',
        labelKey: 'table.feedback.op.markNoNeed',
        condition: 'noNeedOp',
        name: 'markNoNeed',
    },
    {
        label: '标记未处理',
        labelKey: 'table.feedback.op.markUnhandled',
        condition: 'unhandledOp',
        name: 'markUnhandled',
    },
]


// 电话需求（AI 电话记录的非预约类客户诉求，每条归属具体门店）
const tablePhoneRequestCol = [
    {
        name: 'id',
        field: 'id',
        label: '需求编号',
        labelKey: 'table.phone_request.col.id',
        align: 'center',
    },
    {
        name: 'storeName',
        field: 'storeName',
        label: '门店名称',
        labelKey: 'table.phone_request.col.storeName',
        align: 'center',
    },
    {
        name: 'phone',
        field: 'phone',
        label: '联系电话',
        labelKey: 'table.phone_request.col.phone',
        align: 'center',
    },
    {
        // 需求类型：AI 自拟的简短分类标签（自由文本，无枚举），直接展示
        name: 'type',
        field: 'type',
        label: '需求类型',
        labelKey: 'table.phone_request.col.type',
        align: 'center',
    },
    {
        // 长文本：渲染换行、限宽
        name: 'summary',
        field: 'summary',
        label: '简述',
        labelKey: 'table.phone_request.col.summary',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '20rem',
    },
    {
        name: 'detail',
        field: 'detail',
        label: '详细描述',
        labelKey: 'table.phone_request.col.detail',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '30rem',
    },
    {
        name: 'handleStatusName',
        field: 'handleStatusName',
        label: '处理状态',
        labelKey: 'table.phone_request.col.handleStatusName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        // 运营备注：经「编辑」弹窗维护，仅内部可见
        name: 'remark',
        field: 'remark',
        label: '备注',
        labelKey: 'table.phone_request.col.remark',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
    },
    {
        // 门店答复：经「编辑」弹窗维护，客户可见——客户来电查询需求进展时 AI 会读给客户
        name: 'comment',
        field: 'comment',
        label: '答复',
        labelKey: 'table.phone_request.col.comment',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '20rem',
    },
    {
        name: 'createTime',
        field: 'createTime',
        label: '记录时间',
        labelKey: 'table.phone_request.col.createTime',
        align: 'center',
    },
    {
        // 回访情况：次数 + 最近一次（谁在什么时候拨的），无回访展示 '-'
        name: 'callShow',
        field: 'callShow',
        label: '回访记录',
        labelKey: 'table.phone_request.col.callShow',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
    },
    {
        name: 'operation',
        field: 'operation',
        label: '操作',
        labelKey: 'table.phone_request.col.operation',
        align: 'center',
    },
]

export const tablePhoneRequest = {
    tableColumns: tablePhoneRequestCol,
    tableKey: "id",
    selectType: 'none',
    showFullSize: true,
    showTableSetting: true,
}

// 单一「编辑」操作：弹窗内一次编辑备注（仅内部）/答复 comment（客户可见）/处理状态
export const tablePhoneRequestOperation = [
    {
        // 拨打电话：Twilio 回拨桥接（先拨门店呼出电话，店员接起后自动接通客户），点击后二次确认
        label: '拨打电话',
        labelKey: 'table.phone_request.op.call',
        condition: 'callOp',
        name: 'call',
    },
    {
        label: '编辑',
        labelKey: 'table.phone_request.op.edit',
        condition: 'editOp',
        name: 'edit',
    },
]

// AI 通话复盘（每通真实来电的档案 + 裁判评判，每通归属线路绑定的门店）
const tableAiCallReviewCol = [
    {
        name: 'id',
        field: 'id',
        label: 'ID',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'startedAt',
        field: 'startedAt',
        label: '通话时间',
        labelKey: 'table.ai_call_review.col.startedAt',
        align: 'center',
    },
    {
        name: 'storeName',
        field: 'storeName',
        label: '门店名称',
        labelKey: 'table.ai_call_review.col.storeName',
        align: 'center',
    },
    {
        name: 'callerPhone',
        field: 'callerPhone',
        label: '来电号码',
        labelKey: 'table.ai_call_review.col.callerPhone',
        align: 'center',
    },
    {
        name: 'durationShow',
        field: 'durationShow',
        label: '时长',
        labelKey: 'table.ai_call_review.col.durationShow',
        align: 'center',
    },
    {
        name: 'endedByName',
        field: 'endedByName',
        label: '结束方式',
        labelKey: 'table.ai_call_review.col.endedByName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        name: 'langName',
        field: 'langName',
        label: '语言',
        labelKey: 'table.ai_call_review.col.langName',
        align: 'center',
    },
    {
        // 默认隐藏：列表上用不到，要看可在【列可见性调整】里勾出来；详情弹窗里仍有
        name: 'customerTurns',
        field: 'customerTurns',
        label: '客户轮数',
        labelKey: 'table.ai_call_review.col.customerTurns',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'reviewStatusName',
        field: 'reviewStatusName',
        label: '复盘状态',
        labelKey: 'table.ai_call_review.col.reviewStatusName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        // 裁判结论：通过 / 未通过；未复盘为 '-'
        name: 'passName',
        field: 'passName',
        label: '结论',
        labelKey: 'table.ai_call_review.col.passName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        name: 'severityName',
        field: 'severityName',
        label: '严重度',
        labelKey: 'table.ai_call_review.col.severityName',
        align: 'center',
    },
    {
        name: 'tagsShow',
        field: 'tagsShow',
        label: '标签',
        labelKey: 'table.ai_call_review.col.tagsShow',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '12rem',
    },
    {
        name: 'summary',
        field: 'summary',
        label: '一句话结论',
        labelKey: 'table.ai_call_review.col.summary',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '24rem',
    },
    {
        name: 'opsStatusName',
        field: 'opsStatusName',
        label: '处理状态',
        labelKey: 'table.ai_call_review.col.opsStatusName',
        align: 'center',
        type: ComplexTableColumnTypeEnum.ICON_COLOR,
    },
    {
        // 处理标记里填的备注（「处理」弹窗），紧跟处理状态展示
        name: 'opsRemark',
        field: 'opsRemark',
        label: '处理备注',
        labelKey: 'table.ai_call_review.col.opsRemark',
        align: 'center',
        type: ComplexTableColumnTypeEnum.TEXT,
        maxWidth: '16rem',
    },
    {
        // Vapi 报告的结束原因原值（收到 end-of-call-report 才有）；本服务口径的结束方式在「结束方式」列
        name: 'vapiEndedReason',
        field: 'vapiEndedReason',
        label: 'Vapi 原因',
        labelKey: 'table.ai_call_review.col.vapiEndedReason',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'callId',
        field: 'callId',
        label: 'Vapi 通话',
        labelKey: 'table.ai_call_review.col.callId',
        align: 'center',
        defaultVisible: false,
    },
    {
        name: 'operation',
        field: 'operation',
        label: '操作',
        labelKey: 'table.ai_call_review.col.operation',
        align: 'center',
    },
]

export const tableAiCallReview = {
    tableColumns: tableAiCallReviewCol,
    tableKey: "id",
    selectType: 'none',
    showFullSize: true,
    showTableSetting: true,
}

// 数字人接待复盘使用同一套列格式、长文本换行、状态颜色和分页控件。
export const tableReceptionReview = {
    ...tableAiCallReview,
    tableColumns: [
        {name: 'startedAt', field: 'startedAt', align: 'center', labelKey: 'book_ai_call_review.detail.started'},
        tableAiCallReviewCol.find(col => col.name === 'storeName'),
        {name: 'deviceName', field: 'deviceName', align: 'center', labelKey: 'reception_review.device'},
        {name: 'endedByName', field: 'endedByName', align: 'center', labelKey: 'book_ai_call_review.label.ended_by'},
        ...tableAiCallReviewCol.filter(col => ['reviewStatusName', 'passName', 'severityName', 'summary', 'opsStatusName', 'operation'].includes(col.name)),
    ],
}

// 详情（对话、工具调用、评判）+ 处理（运营标记：状态 / 备注）+ 短信消息（门店发给来电号码的历史短信与手动发送，
// 只在来电号码是合法美加号码的行出现）。重判不放行内，入口只在详情弹窗里
export const tableAiCallReviewOperation = [
    {
        label: '详情',
        labelKey: 'table.ai_call_review.op.detail',
        condition: 'detailOp',
        name: 'detail',
    },
    {
        label: '处理',
        labelKey: 'table.ai_call_review.op.ops',
        condition: 'opsOp',
        name: 'ops',
    },
    {
        label: '短信消息',
        labelKey: 'table.ai_call_review.op.sms',
        condition: 'smsOp',
        name: 'sms',
    },
]
