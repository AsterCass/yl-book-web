<template>
  <div class="full-width">

    <!-- AI 通话复盘：每通真实来电结束后 yl-phone-spring-ai 送来的档案（对话、工具调用与返回、每轮系统事实）
         + 定时裁判的评判。门店范围跟随页头：总门店 = 账户有权限的全部门店，切到某家门店 = 只看那家。
         筛选区写法同预约管理：一行 row 自动换行，下拉 / 日期用 grow、文本框用 std -->
    <div class="row items-center">

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.start_date') }}&nbsp;:
        </h6>
      </div>
      <cask-date-picker v-model="selectStartDate" class="q-ma-md" input-class="component-outline-input-grow"/>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.end_date') }}&nbsp;:
        </h6>
      </div>
      <cask-date-picker v-model="selectEndDate" class="q-ma-md" input-class="component-outline-input-grow"/>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.review_status') }}&nbsp;:
        </h6>
      </div>
      <q-select v-model="selectReviewStatus" :menu-offset="[0, 5]" :options="reviewStatusOptions"
                class="q-ma-md component-outline-input-grow"
                clear-icon="fa-solid fa-xmark"
                clearable
                dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                outlined popup-content-class="component-extra-card-std-limit">
      </q-select>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.pass') }}&nbsp;:
        </h6>
      </div>
      <q-select v-model="selectPass" :menu-offset="[0, 5]" :options="passOptions"
                class="q-ma-md component-outline-input-grow"
                clear-icon="fa-solid fa-xmark"
                clearable
                dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                outlined popup-content-class="component-extra-card-std-limit">
      </q-select>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.ops_status') }}&nbsp;:
        </h6>
      </div>
      <q-select v-model="selectOpsStatus" :menu-offset="[0, 5]" :options="opsStatusOptions"
                class="q-ma-md component-outline-input-grow"
                clear-icon="fa-solid fa-xmark"
                clearable
                dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                outlined popup-content-class="component-extra-card-std-limit">
      </q-select>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.ended_by') }}&nbsp;:
        </h6>
      </div>
      <q-select v-model="selectEndedBy" :menu-offset="[0, 5]" :options="endedByOptions"
                class="q-ma-md component-outline-input-grow"
                clear-icon="fa-solid fa-xmark"
                clearable
                dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                outlined popup-content-class="component-extra-card-std-limit">
      </q-select>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.phone') }}&nbsp;:
        </h6>
      </div>
      <q-input v-model="selectPhone" class="q-ma-md component-outline-input-std" dense outlined
               :placeholder="t('book_ai_call_review.placeholder.phone')"
               tabindex="0">
      </q-input>

      <div class="q-ml-md">
        <h6>
          {{ $t('book_ai_call_review.label.keyword') }}&nbsp;:
        </h6>
      </div>
      <q-input v-model="selectKeyword" class="q-ma-md component-outline-input-std" dense outlined
               :placeholder="t('book_ai_call_review.placeholder.keyword')"
               tabindex="0">
      </q-input>

    </div>

    <div class="row">
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated @click="selectData()">
        {{ $t('book_ai_call_review.button.query') }}
      </q-btn>
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             @click="() => {clearSearch(); selectData();}">
        {{ $t('book_ai_call_review.button.clear') }}
      </q-btn>
    </div>

    <div class="q-ml-md q-mt-sm" style="max-width: 80%; opacity: .5; font-size: .85rem">
      {{ $t('book_ai_call_review.note') }}
    </div>

    <cask-complex-table :custom-table-operation="reviewOperations" :table-base-info="tableAiCallReview"
                        :table-data="tableData"
                        :table-dynamic-data="tableDynamicData"
                        class="full-width"
                        style="padding: 2rem 5rem 0 0.5rem"
                        @operationClick="onOperationClick"
                        @enterSearch="selectData()"
                        @toNewPage="(pageObj) => {
                            tableDynamicData.pageNo = pageObj.pageNo
                            tableDynamicData.pageSize = pageObj.pageSize
                            selectData(true)
                          }"
    />

    <!-- 详情弹窗（写法同预约详情 CaskBookDetailDialog）：两列并排，左 = 逐轮对话（每轮下折叠工具调用与系统事实），
         右 = 通话信息 + 裁判评判 + 运营标记；内容超过视口高度时整个弹窗卡片滚动，底部只有一个关闭按钮 -->
    <q-dialog :model-value="showDetail" @hide="showDetail = false"
              transition-show="fade" transition-hide="fade">
      <q-card class="component-cask-dialog-judgement-std" style="max-width: 2000px !important">
        <h5 style="font-weight: 600!important; margin-left: .5rem !important;">
          {{ $t('book_ai_call_review.detail.title') }}
        </h5>

        <q-separator class="component-separator-base" inset spaced="1rem"/>

        <div v-if="detail" class="q-ma-md row no-wrap items-start" style="gap: 2rem;">

          <!-- 左列：对话记录 -->
          <div style="flex: 1 1 44rem; min-width: 36rem; max-width: 54rem;">
            <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.transcript') }}&nbsp;:</h6>

            <div v-if="transcriptGroups.length === 0" class="q-mt-sm" style="opacity: .5; font-size: .85rem;">
              {{ $t('book_ai_call_review.detail.no_transcript') }}
            </div>

            <div v-for="group in transcriptGroups" :key="group.turn" class="q-mt-sm">
              <div v-for="(line, i) in group.lines" :key="i" class="review-line" :class="{'review-line-code': line.code}">
                <!-- 开始说的时刻（门店本地；档案第 3 版起才有）：AI 的话是第一段发出去的时刻，顾客的话是这句话到达服务端的时刻 -->
                <span v-if="line.time" class="review-time">{{ line.time }}</span>
                <span class="review-turn">[{{ line.turn }}]</span>
                <span class="review-role" :class="line.role === 'customer' ? 'review-role-customer' : 'review-role-ai'">
                  {{ line.role === 'customer' ? $t('book_ai_call_review.detail.customer') : $t('book_ai_call_review.detail.ai') }}
                </span>
                <span v-if="line.code" class="review-tag">〔{{ $t('book_ai_call_review.detail.code_tag') }}〕</span>
                <span>:&nbsp;</span>
                <span class="review-text">{{ line.text }}</span>
                <span v-if="line.cut" class="review-tag">〔{{ $t('book_ai_call_review.detail.cut_tag') }}〕</span>
                <span v-if="line.signal" class="review-tag">〔{{ line.signal }}〕</span>
                <span v-if="line.replyAfter != null" class="review-tag">〔{{ $t('book_ai_call_review.detail.reply_after', {s: line.replyAfter}) }}〕</span>
                <!-- Vapi 的识别置信度（报告 vapi.stt 对到这句；几段合成一句时取最低的那段；对不上 / 没有数据显示 —）：
                     低于 50% 标红，悬停看每段与低置信度的词 -->
                <span v-if="line.stt" class="review-stt" :style="`color: ${sttColor(line.stt.confidence)}`">
                  〔{{ line.stt.confidence == null
                    ? $t('book_ai_call_review.detail.stt_none')
                    : $t('book_ai_call_review.detail.stt_tag', {p: pct(line.stt.confidence)}) }}〕
                  <q-tooltip v-if="line.stt.segments.length > 0" max-width="28rem">
                    <div style="font-weight: 600; margin-bottom: .25rem">{{ $t('book_ai_call_review.detail.stt_tooltip') }}</div>
                    <div v-for="(seg, k) in line.stt.segments" :key="k" style="margin-bottom: .25rem">
                      <span style="font-variant-numeric: tabular-nums">{{ seg.confidence == null ? '-' : pct(seg.confidence) + '%' }}</span>
                      <span v-if="seg.sec != null" style="opacity: .7">&nbsp;@{{ seg.sec }}s</span>
                      &nbsp;{{ seg.text }}
                      <div v-if="seg.low && seg.low.length > 0" style="opacity: .8">
                        {{ seg.low.map(w => `${w.word} ${pct(w.confidence)}%`).join(', ') }}
                      </div>
                    </div>
                  </q-tooltip>
                </span>
              </div>

              <q-expansion-item v-if="group.tools.length > 0 || group.record" class="q-ml-md" dense dense-toggle
                                header-class="review-expansion-header"
                                :label="group.tools.length > 0
                                  ? t('book_ai_call_review.detail.tools_label', {n: group.tools.length})
                                  : t('book_ai_call_review.detail.facts_label')">
                <div v-for="tool in group.tools" :key="tool.id" class="review-tool">
                  <div style="font-weight: 600;">
                    {{ tool.name }}
                    <span v-if="tool.outcome" :style="`font-weight: 400; color: ${outcomeColor(tool.outcome)}`">
                      &nbsp;· {{ tool.outcome }}
                    </span>
                  </div>
                  <div class="review-label">{{ $t('book_ai_call_review.detail.input') }}</div>
                  <pre class="review-pre">{{ pretty(tool.input) }}</pre>
                  <div class="review-label">{{ $t('book_ai_call_review.detail.result') }}</div>
                  <pre class="review-pre">{{ tool.result || '-' }}<span v-if="tool.truncated">{{ $t('book_ai_call_review.detail.truncated') }}</span></pre>
                  <!-- 只进档案、模型没看到的后端原因（资源位不足时的资源名与数量；对话里是中性说法） -->
                  <template v-if="tool.detail">
                    <div class="review-label">{{ $t('book_ai_call_review.detail.tool_detail') }}</div>
                    <pre class="review-pre">{{ tool.detail }}</pre>
                  </template>
                </div>
                <div v-if="group.record" class="review-facts q-ml-sm q-mt-xs">
                  <span v-for="f in factItems(group.record)" :key="f.key" class="q-mr-md">{{ f.key }}={{ f.value }}</span>
                </div>
              </q-expansion-item>
            </div>

            <q-expansion-item class="q-mt-lg" dense dense-toggle header-class="review-expansion-header"
                              :label="t('book_ai_call_review.detail.knowledge')">
              <pre class="review-pre review-pre-tall">{{ detail.knowledge || '-' }}</pre>
            </q-expansion-item>
            <!-- Vapi 自己的转写（它那边 STT 的版本，可能与本地记录有出入；裁判不用它） -->
            <q-expansion-item v-if="vapiTranscript" class="q-mt-xs" dense dense-toggle header-class="review-expansion-header"
                              :label="t('book_ai_call_review.detail.vapi_transcript')">
              <pre class="review-pre review-pre-tall">{{ vapiTranscript }}</pre>
            </q-expansion-item>
          </div>

          <!-- 右列：通话信息 + 裁判评判 + 运营标记 -->
          <div style="flex: 0 0 auto; min-width: 26rem; max-width: 32rem;">
            <div style="display: grid; grid-template-columns: max-content 1fr; gap: 0.6rem; align-items: center;">

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.store') }}&nbsp;:</h6>
              <div>{{ detail.storeName || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.caller') }}&nbsp;:</h6>
              <div>{{ detail.callerPhone || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.called') }}&nbsp;:</h6>
              <div>{{ detail.calledPhone || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.started') }}&nbsp;:</h6>
              <div>{{ detail.startedAt || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.ended') }}&nbsp;:</h6>
              <div>{{ detail.endedAt || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.duration') }}&nbsp;:</h6>
              <div>{{ durationShow(detail.durationSec) }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.ended_by') }}&nbsp;:</h6>
              <div :style="`color: ${detail.endedByNameWebColorName}`">
                {{ detail.endedByName || '-' }}
                <span v-if="detail.vapiEndedReason" style="opacity: .6; font-size: .8rem">（Vapi: {{ detail.vapiEndedReason }}）</span>
              </div>

              <h6 style="white-space: nowrap; align-self: flex-start;">{{ $t('book_ai_call_review.detail.recording') }}&nbsp;:</h6>
              <div v-if="detail.callSid">
                <!-- Twilio 录音（双声道 mp3）：带登录头整段取回 blob，再在新窗口交给浏览器播。不在本页放播放器；
                     也不用 Vapi 的 recordingUrl——那个桶是私有的，直接打开 403 -->
                <a href="javascript:void(0)" style="color: rgb(var(--pointer)); font-size: .9rem"
                   :style="recordingLoading ? 'opacity: .5; pointer-events: none' : ''" @click="openRecording">
                  {{ recordingLoading ? $t('book_ai_call_review.detail.recording_loading')
                      : $t('book_ai_call_review.detail.recording_open') }}
                </a>
              </div>
              <div v-else style="opacity: .5;">{{ $t('book_ai_call_review.detail.no_recording') }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.lang') }}&nbsp;:</h6>
              <div>{{ detail.langName || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.turns') }}&nbsp;:</h6>
              <div>{{ detail.customerTurns != null ? detail.customerTurns : '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.review_status') }}&nbsp;:</h6>
              <div :style="`color: ${detail.reviewStatusNameWebColorName}`">{{ detail.reviewStatusName || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.call_id') }}&nbsp;:</h6>
              <div style="overflow-wrap: anywhere; font-size: .8rem; opacity: .8">{{ detail.callId || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.call_sid') }}&nbsp;:</h6>
              <div style="overflow-wrap: anywhere; font-size: .8rem; opacity: .8">{{ detail.callSid || '-' }}</div>

              <h6 style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.service_version') }}&nbsp;:</h6>
              <div>{{ detail.serviceVersion || '-' }}</div>

            </div>

            <!-- 裁判评判 -->
            <h6 class="q-mt-lg" style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.verdict') }}&nbsp;:</h6>
            <template v-if="detail.reviewStatus === AiCallReviewStatusEnum.REVIEWED.code || detail.correctedBy">
              <div class="q-mt-xs">
                <span :style="`color: ${detail.passNameWebColorName}; font-weight: 600`">{{ detail.passName }}</span>
                <span v-if="detail.severityName" class="q-ml-md" style="opacity: .8">
                  {{ $t('book_ai_call_review.detail.severity') }}: {{ detail.severityName }}
                </span>
              </div>
              <template v-if="detail.correctedBy">
                <div class="q-mt-xs text-weight-medium">{{ t('book_ai_call_review.edit.corrected', {user: detail.correctedBy, time: detail.correctedAt}) }}</div>
                <div v-if="detail.reviewStatus === AiCallReviewStatusEnum.REJUDGE.code">{{ t('book_ai_call_review.edit.awaiting') }}</div>
                <div v-else-if="detail.reviewError" class="text-negative">{{ t('book_ai_call_review.edit.rejudge_failed') }} · {{ detail.reviewError }}</div>
                <details v-if="detail.originalVerdict" class="q-my-sm">
                  <summary>{{ t('book_ai_call_review.edit.original') }}</summary>
                  <div>{{ t(detail.originalVerdict.pass ? 'book_ai_call_review.pass_true' : 'book_ai_call_review.pass_false') }}
                    · {{ AiCallReviewSeverityEnum.fromCode(detail.originalVerdict.severity)?.name }}</div>
                  <div>{{ detail.originalVerdict.tags?.join(' / ') }}</div>
                  <div style="white-space:pre-wrap">{{ detail.originalVerdict.summary }}</div>
                  <div style="white-space:pre-wrap">{{ t('book_ai_call_review.detail.did') }} · {{ detail.originalVerdict.did }}</div>
                  <div v-for="(p,i) in detail.originalVerdict.problems" :key="i" style="white-space:pre-wrap">[{{ p.turn ?? '–' }}] {{ p.criterion }} · {{ AiCallReviewSeverityEnum.fromCode(p.severity)?.name }} · {{ p.issue }}</div>
                </details>
              </template>
              <div v-if="detail.judgeModel" class="q-mt-xs" style="opacity: .5; font-size: .78rem;">
                {{ detail.judgeModel }}<span v-if="detail.judgeEffort"> / {{ detail.judgeEffort }}</span>
                <span v-if="detail.criteriaVersion"> / {{ detail.criteriaVersion }}</span> · {{ detail.reviewedAt }}
                <span v-if="detail.rejudgeCount > 0"> · {{ $t('book_ai_call_review.detail.rejudge_count', {n: detail.rejudgeCount}) }}</span>
              </div>
              <div v-if="detailTags.length > 0" class="q-mt-xs">
                <q-chip v-for="tag in detailTags" :key="tag" dense size="sm" outline>{{ tag }}</q-chip>
              </div>
              <div class="q-mt-sm" style="white-space: pre-wrap;">{{ detail.summary || '-' }}</div>
              <div v-if="detail.did" class="q-mt-sm" style="font-size: .9rem;">
                <span class="review-label">{{ $t('book_ai_call_review.detail.did') }}: </span>
                <span style="white-space: pre-wrap;">{{ detail.did }}</span>
              </div>
              <div v-if="detailProblems.length > 0" class="q-mt-sm">
                <div class="review-label">{{ $t('book_ai_call_review.detail.problems') }}</div>
                <div v-for="(p, i) in detailProblems" :key="i" class="q-mt-xs" style="font-size: .9rem;">
                  <span class="review-turn">[{{ p.turn != null ? p.turn : '-' }}]</span>
                  <span class="q-ml-xs" style="font-weight: 600;">{{ p.criterion || '' }}</span>
                  <span v-if="p.severity" class="q-ml-xs" :style="`color: ${severityColor(p.severity)}`">{{ p.severity }}</span>
                  <span class="q-ml-xs" style="white-space: pre-wrap;">{{ p.issue }}</span>
                </div>
              </div>
            </template>
            <div v-else-if="detail.reviewStatus === AiCallReviewStatusEnum.FAILED.code" class="q-mt-xs"
                 style="color: rgb(200, 60, 60); white-space: pre-wrap; font-size: .9rem;">
              {{ $t('book_ai_call_review.detail.failed') }}: {{ detail.reviewError || '-' }}
            </div>
            <div v-else-if="detail.reviewStatus === AiCallReviewStatusEnum.NO_DIALOGUE.code" class="q-mt-xs" style="opacity: .5;">
              {{ $t('book_ai_call_review.detail.no_dialogue') }}
            </div>
            <div v-else class="q-mt-xs" style="opacity: .5;">
              {{ $t('book_ai_call_review.detail.pending') }}
            </div>

            <!-- 代码核对的系统备注：语言不符、该挂没挂、写入没成、被抢位、走了兜底、首包慢…（裁判也拿到了同一份） -->
            <div v-if="detailChecks.length > 0" class="q-mt-sm">
              <div class="review-label">{{ $t('book_ai_call_review.detail.checks') }}</div>
              <div v-for="(c, i) in detailChecks" :key="i" class="q-mt-xs" style="font-size: .85rem; opacity: .85;">
                <q-badge outline color="grey-7" class="q-mr-xs">{{ c.key }}</q-badge>
                <span style="white-space: pre-wrap;">{{ c.note }}</span>
              </div>
            </div>

            <!-- 运营标记 -->
            <h6 class="q-mt-lg" style="white-space: nowrap;">{{ $t('book_ai_call_review.detail.ops') }}&nbsp;:</h6>
            <div class="q-mt-xs">
              <span :style="`color: ${detail.opsStatusNameWebColorName}`">{{ detail.opsStatusName }}</span>
              <span v-if="detail.opsTime" class="q-ml-md" style="opacity: .5; font-size: .78rem;">
                {{ $t('book_ai_call_review.detail.ops_by') }} {{ detail.opsTime }}
              </span>
            </div>
            <div v-if="detail.opsRemark" class="q-mt-xs" style="white-space: pre-wrap; font-size: .9rem;">{{ detail.opsRemark }}</div>

            <div class="row q-mt-md" style="gap: .6rem;">
              <q-btn v-if="canUpdate" class="shadow-1 component-outline-btn-grow" no-caps unelevated @click="openOps(detail)">
                {{ $t('book_ai_call_review.ops_dialog.title') }}
              </q-btn>
              <q-btn v-if="canUpdate && detail.rejudgeOp" class="shadow-1 component-outline-btn-grow" no-caps unelevated
                     :loading="rejudging" @click="openRejudge(detail)">
                {{ $t('book_ai_call_review.detail.rejudge') }}
              </q-btn>
            </div>
          </div>

        </div>

        <div class="row q-mt-xl q-mb-md justify-center">
          <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated @click="showDetail = false">
            {{ $t('book_ai_call_review.detail.close') }}
          </q-btn>
        </div>
      </q-card>
    </q-dialog>

    <!-- 运营标记弹窗：处理状态 + 备注（保存空内容即清空），写法同预约管理的分配弹窗 -->
    <q-dialog :model-value="showOps" transition-hide="fade" no-backdrop-dismiss no-shake
              transition-show="fade" @hide="showOps = false">
      <q-card class="component-cask-dialog-judgement-std" style="width: 46rem; max-width: 95vw !important">
        <h5 style="font-weight: 600!important; margin-left: .5rem !important;">
          {{ $t('book_ai_call_review.ops_dialog.title') }}
        </h5>

        <q-separator class="component-separator-base" inset spaced="1rem"/>

        <div class="q-ma-md">
          <h6>{{ $t('book_ai_call_review.ops_dialog.status_label') }}&nbsp;:</h6>
          <q-select v-model="opsStatus" :menu-offset="[0, 5]" :options="opsStatusOptions"
                    class="component-outline-input-grow q-mt-sm"
                    dropdown-icon="fa-solid fa-caret-down" menu-anchor="bottom start"
                    outlined popup-content-class="component-extra-card-std-limit"/>

          <h6 class="q-mt-md">{{ $t('book_ai_call_review.ops_dialog.remark_label') }}&nbsp;:</h6>
          <q-input v-model="opsRemark" class="component-outline-input-grow q-mt-sm" dense outlined
                   :placeholder="t('book_ai_call_review.ops_dialog.remark_placeholder')"/>
          <template v-if="opsVerdict">
            <q-separator spaced="lg"/>
            <div class="row q-col-gutter-sm">
              <q-select class="col-6" outlined dense emit-value map-options v-model="opsVerdict.pass"
                        :label="t('book_ai_call_review.edit.conclusion')" :options="passOptions"/>
              <q-select class="col-6" outlined dense emit-value map-options v-model="opsVerdict.severity"
                        :label="t('book_ai_call_review.detail.severity')" :options="severityOptions"/>
            </div>
            <q-select class="q-mt-md" outlined dense multiple use-chips v-model="opsVerdict.tags"
                      :options="opsTags" :label="t('book_ai_call_review.edit.tags')"/>
            <q-input class="q-mt-md" outlined dense autogrow v-model="opsVerdict.summary" :label="t('book_ai_call_review.edit.summary')"/>
            <q-input class="q-mt-md" outlined dense autogrow v-model="opsVerdict.did" :label="t('book_ai_call_review.detail.did')"/>
            <h6 class="q-mt-md">{{ t('book_ai_call_review.detail.problems') }}</h6>
            <div v-for="(p,index) in opsVerdict.problems" :key="index" class="q-mt-md">
              <div class="row q-col-gutter-sm">
                <q-input class="col-4" outlined dense type="number" min="0" step="1" v-model.number="p.turn" :label="t('book_ai_call_review.edit.turn')"/>
                <q-input class="col-4" outlined dense v-model="p.criterion" :label="t('book_ai_call_review.edit.criterion')" placeholder="C0–C10"/>
                <q-select class="col-4" outlined dense emit-value map-options v-model="p.severity" :options="problemSeverityOptions" :label="t('book_ai_call_review.detail.severity')"/>
              </div>
              <q-input class="q-mt-sm" outlined dense autogrow v-model="p.issue" :label="t('book_ai_call_review.edit.issue')"/>
              <q-btn flat dense no-caps color="negative" :label="t('book_ai_call_review.edit.remove')" @click="opsVerdict.problems.splice(index,1)"/>
            </div>
            <q-btn outline dense no-caps class="q-mt-sm" :label="t('book_ai_call_review.edit.add')"
                   @click="opsVerdict.problems.push({turn:null, criterion:'', severity:'minor', issue:''})"/>
          </template>
        </div>

        <div class="row q-mt-xl q-mb-md justify-evenly">
          <q-btn class="shadow-1 component-full-btn-grow" no-caps unelevated :loading="opsSaving"
                 @click="saveOps">
            {{ $t('main_setting_save') }}
          </q-btn>
          <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated
                 @click="showOps = false">
            {{ $t('main_setting_cancel') }}
          </q-btn>
        </div>
      </q-card>
    </q-dialog>

    <!-- 短信消息：门店发给这通来电号码的历史短信 + 手动发送（号码与发件门店由后端从这条记录取） -->
    <cask-sms-dialog v-model="showSms" :review-id="smsReviewId"/>

    <!-- 重判确认：覆盖现有评判、等下一轮定时裁判（每小时）、消耗一次模型调用 -->
    <cask-dialog-judgment v-model="showRejudge"
                          :callback-method="onConfirmRejudge"
                          :dialog-judgment-data="{
                            title: t('book_ai_call_review.rejudge_dialog.title'),
                            content: t(rejudgeRow?.correctedBy ? 'book_ai_call_review.edit.confirm_rejudge' : 'book_ai_call_review.rejudge_dialog.content'),
                            falseLabel: t('book_ai_call_review.rejudge_dialog.cancel'),
                            trueLabel: t('book_ai_call_review.rejudge_dialog.confirm'),
                          }"
    />

  </div>
</template>

<script setup>

import {computed, onMounted, ref, watch} from "vue";
import {useI18n} from 'vue-i18n'
import {useGlobalStateStore} from '@/utils/global-state.js'
import {notifyTopPositive, notifyTopWarning} from "@/utils/notification-tools.js";
import CaskComplexTable from "@/ui/components/CaskComplexTable.vue";
import CaskDatePicker from "@/ui/components/CaskDatePicker.vue";
import {tableAiCallReview, tableAiCallReviewOperation} from "@/tables/book.js";
import {
  bookAiCallReviewDetail,
  bookAiCallReviewList,
  bookAiCallReviewOps,
  bookAiCallReviewEditForm,
  bookAiCallReviewRecording,
  bookAiCallReviewRejudge
} from "@/api/book.js";
import CaskDialogJudgment from "@/ui/components/CaskDialogJudgment.vue";
import CaskSmsDialog from "@/ui/components/CaskSmsDialog.vue";
import {smsIsUsNumber} from "@/utils/sms.js";
import {
  AiCallEndedByEnum,
  AiCallLangEnum,
  AiCallReviewOpsStatusEnum,
  AiCallReviewSeverityEnum,
  AiCallReviewStatusEnum
} from "@/constants/enums/book.js";

const {t, locale} = useI18n()
const globalState = useGlobalStateStore()
const canUpdate = computed(() => globalState.hasPermission('book:ai-call-review:update'))
const reviewOperations = computed(() => tableAiCallReviewOperation.filter(op => op.name !== 'ops' || canUpdate.value))
const severityOptions = AiCallReviewSeverityEnum.toSelectForm()
const problemSeverityOptions = severityOptions.filter(option => option.value !== 'none')

// 筛选：通话日期区间（默认不限）+ 复盘状态 / 结论 / 处理状态 / 结束方式 + 来电号码 / 关键词
const selectStartDate = ref("")
const selectEndDate = ref("")
const selectReviewStatus = ref(null)
const selectPass = ref(null)
const selectOpsStatus = ref(null)
const selectEndedBy = ref(null)
const selectPhone = ref("")
const selectKeyword = ref("")
const reviewStatusOptions = ref(AiCallReviewStatusEnum.toSelectForm())
const opsStatusOptions = ref(AiCallReviewOpsStatusEnum.toSelectForm())
const endedByOptions = ref(AiCallEndedByEnum.toSelectForm())
const passOptions = ref([
  {label: t('book_ai_call_review.pass_true'), value: true},
  {label: t('book_ai_call_review.pass_false'), value: false},
])

function clearSearch() {
  selectStartDate.value = ""
  selectEndDate.value = ""
  selectReviewStatus.value = null
  selectPass.value = null
  selectOpsStatus.value = null
  selectEndedBy.value = null
  selectPhone.value = ""
  selectKeyword.value = ""
}

const tableData = ref([])
const tableDynamicData = ref(
    {
      inLoading: true,
      pageNo: 1,
      pageSize: 10,
      dataSum: 0,
      multiple: false,
    }
)

// 默认从第一页开始查询；翻页/操作后刷新传 keepPage = true 保持当前页
function selectData(keepPage = false) {
  if (!keepPage) {
    tableDynamicData.value.pageNo = 1
  }
  tableDynamicData.value.inLoading = true
  bookAiCallReviewList({
    pageNo: tableDynamicData.value.pageNo,
    pageSize: tableDynamicData.value.pageSize,
    startDateStr: selectStartDate.value || null,
    endDateStr: selectEndDate.value || null,
    reviewStatus: selectReviewStatus.value ? selectReviewStatus.value.value : null,
    opsStatus: selectOpsStatus.value ? selectOpsStatus.value.value : null,
    pass: selectPass.value ? selectPass.value.value : null,
    endedBy: selectEndedBy.value ? selectEndedBy.value.value : null,
    phone: selectPhone.value || null,
    keyword: selectKeyword.value || null,
  }).then(res => {
    if (!res || !res.data || !res.data.data) {
      tableDynamicData.value.inLoading = false
      return
    }
    tableDynamicData.value.dataSum = res.data.data.total
    tableData.value = (res.data.data.records || []).map(row => decorate(row))
    tableDynamicData.value.inLoading = false
  })
}

// 行装饰：枚举名与颜色（ICON_COLOR 列）、时长与标签的展示文本；列表与详情共用
function decorate(row) {
  const reviewEnum = AiCallReviewStatusEnum.fromCode(row.reviewStatus)
  const opsEnum = AiCallReviewOpsStatusEnum.fromCode(row.opsStatus)
  const endedEnum = AiCallEndedByEnum.fromCode(row.endedBy)
  const langEnum = AiCallLangEnum.fromCode(row.lang)
  const severityEnum = AiCallReviewSeverityEnum.fromCode(row.severity)
  let passName = '-'
  let passColor = 'rgb(128, 128, 128)'
  if (row.pass === true) {
    passName = t('book_ai_call_review.pass_true')
    passColor = 'rgb(68, 117, 80)'
  } else if (row.pass === false) {
    passName = t('book_ai_call_review.pass_false')
    passColor = 'rgb(200, 60, 60)'
  }
  return {
    ...row,
    storeName: row.storeName || '-',
    callerPhone: row.callerPhone || '-',
    durationShow: durationShow(row.durationSec),
    endedByName: endedEnum ? endedEnum.name : (row.endedBy || '-'),
    endedByNameWebColorName: endedEnum ? endedEnum.color : 'rgb(128, 128, 128)',
    langName: langEnum ? langEnum.name : (row.lang || '-'),
    reviewStatusName: reviewEnum ? reviewEnum.name : '',
    reviewStatusNameWebColorName: reviewEnum ? reviewEnum.color : 'rgb(128, 128, 128)',
    passName,
    passNameWebColorName: passColor,
    severityName: severityEnum ? severityEnum.name : (row.severity || ''),
    tagsShow: parseJsonArray(row.tags).join(' / '),
    summary: row.summary || '',
    opsStatusName: opsEnum ? opsEnum.name : '',
    opsStatusNameWebColorName: opsEnum ? opsEnum.color : 'rgb(128, 128, 128)',
    opsRemark: row.opsRemark || '',
    detailOp: true,
    opsOp: true,
    // 短信消息：有来电号码且是合法美加号码的行才有（匿名来电、国际号码发不了也没有历史）
    smsOp: smsIsUsNumber(row.callerPhone),
    // 重判（入口只在详情弹窗）：裁判跑过（已复盘 / 复盘失败）且客户说过话的才能重判
    rejudgeOp: (row.reviewStatus === AiCallReviewStatusEnum.REVIEWED.code
        || row.reviewStatus === AiCallReviewStatusEnum.FAILED.code) && row.customerTurns > 0,
  }
}

function durationShow(sec) {
  if (sec == null) {
    return '-'
  }
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return m > 0 ? t('book_ai_call_review.duration.minutes', {m, s}) : t('book_ai_call_review.duration.seconds', {s})
}

function parseJsonArray(text) {
  if (!text) {
    return []
  }
  try {
    const arr = JSON.parse(text)
    return Array.isArray(arr) ? arr : []
  } catch (e) {
    return []
  }
}

function parseJsonObject(text) {
  if (!text) {
    return null
  }
  try {
    const obj = JSON.parse(text)
    return obj && typeof obj === 'object' ? obj : null
  } catch (e) {
    return null
  }
}

// ===== 详情 =====

const showDetail = ref(false)
const detail = ref(null)
// 按轮分组的对话：{turn, lines[{turn, role, text, code, cut, signal}], tools[{id, name, input, result, truncated, outcome}], record}
const transcriptGroups = ref([])
const detailTags = ref([])
const detailProblems = ref([])
// 代码核对的系统备注 [{key, turn, note}]
const detailChecks = ref([])
// Vapi 报告里的转写（档案正文 vapi.transcript；没收到报告为空）
const vapiTranscript = ref('')
// 录音取回中（整段 mp3 几 MB，期间链接置灰防重复点）
const recordingLoading = ref(false)

// 在新窗口打开 Twilio 录音：先同步开一个空窗口再去取 blob——等异步回来再 window.open 会被浏览器当弹窗拦掉；
// 取到后把窗口定位到对象 URL，浏览器用自带播放器播（Twilio 媒体不支持 Range，整段取回后才能拖进度条）。
// 业务错误以 JSON 返回，按 blob 类型区分后关掉空窗口并提示（口径同预约导出）
function openRecording() {
  if (recordingLoading.value || !detail.value || !detail.value.id) {
    return
  }
  const win = window.open('', '_blank')
  recordingLoading.value = true
  bookAiCallReviewRecording(detail.value.id).then(async res => {
    const blob = res && res.data
    if (!blob) {
      win && win.close()
      return
    }
    if (blob.type && blob.type.includes('application/json')) {
      win && win.close()
      try {
        const errorObj = JSON.parse(await blob.text())
        notifyTopWarning(errorObj.message || t('error_request'))
      } catch (e) {
        notifyTopWarning(t('error_request'))
      }
      return
    }
    const url = window.URL.createObjectURL(blob)
    if (win) {
      win.location.href = url
    } else {
      window.open(url, '_blank')
    }
    // 对象 URL 留给新窗口用，这里不 revoke（revoke 后新窗口就加载不到了；随页面关闭一起释放）
  }).catch(() => {
    win && win.close()
  }).finally(() => {
    recordingLoading.value = false
  })
}

function openDetail(row) {
  bookAiCallReviewDetail(row.id).then(res => {
    if (!res || !res.data || !res.data.data) {
      return
    }
    const data = decorate(res.data.data)
    detail.value = data
    detailTags.value = parseJsonArray(data.tags)
    detailProblems.value = parseJsonArray(data.problems)
    detailChecks.value = parseJsonArray(data.checks)
    const dossier = parseJsonObject(data.dossier)
    vapiTranscript.value = dossier && dossier.vapi && dossier.vapi.transcript ? String(dossier.vapi.transcript) : ''
    transcriptGroups.value = buildGroups(dossier)
    attachStt(transcriptGroups.value, dossier && dossier.vapi ? dossier.vapi.stt : null)
    showDetail.value = true
  })
}

// 档案正文 → 按轮分组：transcript 的句子按轮归堆，tools / turns / writes 挂到各自的轮上；写入结局按"同轮同名工具按顺序"配到工具上
function buildGroups(dossier) {
  if (!dossier) {
    return []
  }
  const groups = []
  const byTurn = new Map()
  const group = (turn) => {
    if (!byTurn.has(turn)) {
      const g = {turn, lines: [], tools: [], record: null}
      byTurn.set(turn, g)
      groups.push(g)
    }
    return byTurn.get(turn)
  }
  // 顾客说完后 AI 的第一句（垫话也算：顾客最先听到的就是它）标出回复用时 = 两句开始时刻之差（档案第 3 版起每句带 at）
  let customerAt = null
  for (const line of (dossier.transcript || [])) {
    const copy = {...line}
    if (line.role === 'customer') {
      customerAt = line.at || null
    } else if (customerAt != null && line.at) {
      copy.replyAfter = (Math.max(0, line.at - customerAt) / 1000).toFixed(1)
      customerAt = null
    }
    group(line.turn).lines.push(copy)
  }
  for (const tool of (dossier.tools || [])) {
    group(tool.turn).tools.push({...tool, outcome: null})
  }
  for (const record of (dossier.turns || [])) {
    group(record.turn).record = record
  }
  for (const w of (dossier.writes || [])) {
    const g = byTurn.get(w.turn)
    if (!g) {
      continue
    }
    const tool = g.tools.find(x => x.name === w.tool && !x.outcome)
    if (tool) {
      tool.outcome = w.outcome
    }
  }
  // 发了挂断 / 转接信号的那一轮：最后一句 AI 的话后面标出来
  for (const g of groups) {
    let signal = null
    for (const tool of g.tools) {
      if (tool.name === 'end_call') {
        signal = t('book_ai_call_review.detail.signal_end')
      } else if (tool.name === 'transfer_to_staff' && tool.result && tool.result.startsWith('Transferring')) {
        signal = t('book_ai_call_review.detail.signal_transfer')
      }
    }
    if (signal) {
      for (let i = g.lines.length - 1; i >= 0; i--) {
        if (g.lines[i].role === 'ai') {
          g.lines[i].signal = signal
          break
        }
      }
    }
  }
  groups.sort((a, b) => a.turn - b.turn)
  return groups
}

// 识别置信度的比较口径：小写、只留字母数字与汉字（标点、空白差异不算）
function sttKey(text) {
  return String(text || '').toLowerCase().replace(/[^0-9a-z\u4e00-\u9fff]+/g, '')
}

// Vapi 报告里顾客的每一段（vapi.stt：{text, at, endAt, sec, confidence, low[{word, confidence}]}）对到对话记录的顾客句上。
// 一段不一定等于一句（停顿被拆开、或几段没听到回复被合成一句），所以按顺序把「文本被这句包含」的连续几段都归给它；
// 对不上的段（我们没收到、或文本有出入）往后最多跳 3 段再找。文本对不上时按时间：上一句顾客话之后、这句到达服务端
// （line.at，顾客说完之后）前后 2 秒内说完的那几段。挂到 line.stt：{confidence 取各段最低（没有 = null，显示 —）, segments}。
// 报告里没有 stt（没收到报告、或这个功能上线前的档案）时一句都不标
function attachStt(groups, stt) {
  if (!Array.isArray(stt)) {
    return
  }
  let p = 0
  let prevAt = null
  for (const g of groups) {
    for (const line of g.lines) {
      if (line.role !== 'customer') {
        continue
      }
      const segments = matchByText(stt, p, sttKey(line.text)) || matchByTime(stt, p, prevAt, line.at)
      if (segments.length > 0) {
        p = stt.indexOf(segments[segments.length - 1]) + 1
      }
      prevAt = line.at || prevAt
      const known = segments.filter(s => typeof s.confidence === 'number')
      line.stt = {
        confidence: known.length > 0 ? Math.min(...known.map(s => s.confidence)) : null,
        segments,
      }
    }
  }
}

// 从 p 往后最多 4 段里找第一段文本被这句包含的，再把紧跟着的同样被包含的几段一起拿走；一段都没有返回 null
function matchByText(stt, p, key) {
  if (!key) {
    return null
  }
  for (let j = p; j < Math.min(stt.length, p + 4); j++) {
    const k = sttKey(stt[j].text)
    if (!k || !key.includes(k)) {
      continue
    }
    const out = []
    while (j < stt.length) {
      const kk = sttKey(stt[j].text)
      if (!kk || !key.includes(kk)) {
        break
      }
      out.push(stt[j])
      j++
    }
    return out
  }
  return null
}

// 时间兜底：从 p 起、在上一句顾客话之后且不晚于这句到达 2 秒说完的连续几段
function matchByTime(stt, p, prevAt, at) {
  const out = []
  if (!at) {
    return out
  }
  for (let j = p; j < stt.length; j++) {
    const end = stt[j].endAt || stt[j].at
    if (!end || end > at + 2000) {
      break
    }
    if (prevAt == null || end > prevAt) {
      out.push(stt[j])
    }
  }
  return out
}

function pct(v) {
  return Math.round((Number(v) || 0) * 100)
}

// 识别置信度配色：低于 50% 标红，其余（含没有数据）淡灰
function sttColor(v) {
  if (typeof v === 'number' && v < 0.5) {
    return 'rgb(214, 96, 77)'
  }
  return 'rgba(var(--text-color), .45)'
}

// TURN_LOG 里值得一眼看到的字段（为空 / false / -1 的不显示）
const FACT_KEYS = ['source', 'hops', 'methods', 'writes', 'firstPacketMs', 'answerMs', 'totalMs', 'modelMs', 'ack', 'nudge',
  'transferMatch', 'transferResent', 'transferSaid', 'leak', 'emptyHop', 'langRetry', 'prefaceDropped', 'superseded', 'cache']

function factItems(record) {
  const out = []
  for (const key of FACT_KEYS) {
    const v = record[key]
    if (v === null || v === undefined || v === '' || v === false || v === -1) {
      continue
    }
    out.push({key, value: v === true ? 'yes' : v})
  }
  return out
}

function pretty(obj) {
  if (obj === null || obj === undefined) {
    return '-'
  }
  try {
    return JSON.stringify(obj, null, 1)
  } catch (e) {
    return String(obj)
  }
}

function outcomeColor(outcome) {
  return outcome === 'done' ? 'rgb(68, 117, 80)' : 'rgb(200, 60, 60)'
}

function severityColor(severity) {
  const e = AiCallReviewSeverityEnum.fromCode(severity)
  return e ? e.color : 'rgb(128, 128, 128)'
}

// ===== 运营标记（处理状态 + 备注） =====

const showOps = ref(false)
const opsId = ref("")
const opsStatus = ref(null)
const opsRemark = ref("")
// 保存中：按钮 loading 防重复提交
const opsSaving = ref(false)

const opsVersion = ref(null)
const opsVerdict = ref(null)
const opsTags = ref([])
let openedVerdict = ''
let opsRequest = 0

function openOps(row) {
  if (!canUpdate.value) return
  const request = ++opsRequest
  bookAiCallReviewEditForm(row.id).then(res => {
    const form = res?.data?.data
    if (!form || request !== opsRequest || !canUpdate.value) return
    opsId.value = row.id
    opsVersion.value = form.editVersion
    opsStatus.value = AiCallReviewOpsStatusEnum.fromCodeToSelectFrom(form.opsStatus)
    opsRemark.value = form.opsRemark || ''
    opsTags.value = form.tagOptions
    opsVerdict.value = form.verdict || null
    openedVerdict = JSON.stringify(opsVerdict.value)
    showOps.value = true
  })
}

function saveOps() {
  if (!canUpdate.value || opsSaving.value || !opsStatus.value) return
  let verdict
  if (opsVerdict.value && JSON.stringify(opsVerdict.value) !== openedVerdict) {
    verdict = {...opsVerdict.value, problems: opsVerdict.value.problems.map(p => ({...p, turn: p.turn === '' ? null : p.turn}))}
    if ((!verdict.pass && verdict.severity !== 'major') ||
        (verdict.pass && !verdict.problems.length && verdict.severity !== 'none') ||
        (verdict.problems.length && verdict.severity === 'none') ||
        (verdict.problems.some(p => p.severity === 'major') && verdict.severity !== 'major')) {
      notifyTopWarning(t('book_ai_call_review.edit.severity_conflict'))
      return
    }
    if (verdict.problems.some(p => !p.criterion?.trim() || !p.issue?.trim() ||
        (p.turn != null && (!Number.isInteger(p.turn) || p.turn < 0)))) {
      notifyTopWarning(t('book_ai_call_review.edit.invalid_problem'))
      return
    }
  }
  opsSaving.value = true
  bookAiCallReviewOps(opsId.value, {
    editVersion: opsVersion.value,
    opsStatus: opsStatus.value.value,
    opsRemark: opsRemark.value,
    verdict,
  }).then(res => {
    if (!res || !res.data) {
      return
    }
    showOps.value = false
    notifyTopPositive(t('book_ai_call_review.notify.ops_success'))
    selectData(true)
    // 详情弹窗开着就同步刷新里面的标记
    if (showDetail.value && detail.value && detail.value.id === opsId.value) {
      openDetail(detail.value)
    }
  }).finally(() => {
    opsSaving.value = false
  })
}

function onOperationClick(name, row) {
  if (name === 'detail') {
    openDetail(row)
  }
  if (name === 'ops') {
    openOps(row)
  }
  if (name === 'sms') {
    smsReviewId.value = row.id
    showSms.value = true
  }
}

// ===== 短信消息（历史 + 手动发送，CaskSmsDialog） =====

const showSms = ref(false)
const smsReviewId = ref("")

// ===== 重判（二次确认：会覆盖现有评判、等下一轮定时裁判，并消耗一次模型调用） =====

const showRejudge = ref(false)
const rejudgeRow = ref(null)
const rejudging = ref(false)

function openRejudge(row) {
  if (!canUpdate.value) return
  rejudgeRow.value = row
  showRejudge.value = true
}

function onConfirmRejudge(confirmed) {
  showRejudge.value = false
  if (!confirmed || !rejudgeRow.value || rejudging.value) {
    return
  }
  const row = rejudgeRow.value
  rejudging.value = true
  bookAiCallReviewRejudge(row.id, row.editVersion).then(res => {
    if (!res || !res.data) {
      return
    }
    notifyTopPositive(t('book_ai_call_review.notify.rejudge_success'))
    selectData(true)
    if (showDetail.value && detail.value && detail.value.id === row.id) {
      openDetail(row)
    }
  }).finally(() => {
    rejudging.value = false
  })
}

onMounted(() => {
  selectData()
})

// 表格行里的状态名等是取数时按当时语言生成的：切换界面语言后重新取当前页（同 ZyyStaffDevice）
watch(locale, () => {
  selectData(true)
})
</script>

<style scoped lang="scss">

// 对话里的一句：轮次 + 角色 + 正文；代码念的固定句淡显
.review-line {
  margin-top: .25rem;
  font-size: .9rem;
  line-height: 1.5;
}

.review-line-code {
  opacity: .55;
  font-style: italic;
}

.review-turn {
  opacity: .5;
  font-size: .8rem;
}

// 每句开始说的时刻
.review-time {
  opacity: .5;
  font-size: .8rem;
  font-variant-numeric: tabular-nums;
  margin-right: .35rem;
}

.review-role {
  font-weight: 600;
  margin-left: .3rem;
}

.review-role-customer {
  color: rgb(74, 124, 168);
}

.review-role-ai {
  color: rgb(68, 117, 80);
}

.review-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.review-tag {
  opacity: .55;
  font-size: .8rem;
}

.review-stt {
  font-size: .8rem;
  cursor: default;
}

.review-label {
  opacity: .55;
  font-size: .8rem;
}

// 每轮下折叠的工具调用：左侧细线分组（同预约详情里历史预约的边框卡片风格）
.review-tool {
  padding: .4rem .6rem;
  margin: .3rem 0 .3rem .5rem;
  border-left: 2px solid rgba(var(--text-color), .25);
}

.review-facts {
  font-size: .8rem;
  opacity: .75;
  word-break: break-all;
}

:deep(.review-expansion-header) {
  opacity: .7;
  font-size: .85rem;
  padding-left: 0;
}

// 工具参数 / 返回、知识正文：等宽块，超长内部滚动（同预约详情里历史列表的内部滚动）
.review-pre {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  font-size: .8rem;
  margin: .2rem 0 .4rem 0;
  max-height: 14rem;
  overflow: auto;
  padding: .3rem .5rem;
  border-radius: 4px;
  background: rgba(var(--text-color), .06);
}

.review-pre-tall {
  max-height: 24rem;
}

</style>
