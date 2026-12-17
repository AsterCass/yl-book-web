<template>

  <div class="full-width">
    <div class="row items-center">

      <div class="q-ml-md">
        <h6>
          {{ $t('user_store.label.id') }}&nbsp;:
        </h6>
      </div>
      <q-input v-model="selectId" class="q-ma-md component-outline-input-std" dense outlined
               :placeholder="t('user_store.placeholder.id')"
               tabindex="0">
      </q-input>

      <div class="q-ml-md">
        <h6>
          {{ $t('user_store.label.name') }}&nbsp;:
        </h6>
      </div>
      <q-input v-model="selectName" class="q-ma-md component-outline-input-std" dense outlined
               :placeholder="t('user_store.placeholder.name')"
               tabindex="0">
      </q-input>

      <div class="q-ml-md">
        <h6>
          {{ $t('user_store.label.phone') }}&nbsp;:
        </h6>
      </div>
      <q-input v-model="selectPhone" class="q-ma-md component-outline-input-std" dense outlined
               :placeholder="t('user_store.placeholder.phone')"
               tabindex="0">
      </q-input>

    </div>

    <div class="row">
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push unelevated
             @click="selectData()">
        {{ $t('user_store.button.query') }}
      </q-btn>
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push
             unelevated
             @click="clearUpsertParam(); isNew = true; showUpsert = true">
        {{ $t('user_store.button.add') }}
      </q-btn>
      <q-btn class="q-ma-md shadow-2 component-full-btn-grow" no-caps push
             unelevated @click="()=> {clearSearch(); selectData();}">
        {{ $t('user_store.button.clear') }}
      </q-btn>
    </div>

    <cask-complex-table :custom-table-operation="tableStoreOperation" :table-base-info="tableStore"
                        :table-data="tableData"
                        :table-dynamic-data="tableDynamicData"
                        class="full-width"
                        style="padding: 2rem 5rem 0 0.5rem"
                        @operationClick="(name, row) => {
                            if(name === 'update') {
                              clearUpsertParam();
                              updateId = row.id
                              upsertName = row.name
                              upsertExternalName = row.externalName
                              upsertExternalNameZh = row.externalNameZh
                              upsertAddress = row.address
                              upsertAddressZh = row.addressZh
                              upsertDirectionsEn = (row.directions && row.directions.en) || ''
                              upsertDirectionsZh = (row.directions && row.directions.zh) || ''
                              storePrompts.ai_prompt = row.aiPrompt || ''
                              storePrompts.reception_ai_prompt = row.receptionAiPrompt || ''
                              upsertPhone = row.phone
                              upsertAiPhone = row.aiPhone
                              upsertOutboundPhone = row.outboundPhone
                              upsertGoogleReviewUrl = row.googleReviewUrl || ''
                              upsertDesc = row.description
                              upsertGoogleCalendarIdList = row.googleCalendarIdList || []
                              upsertRestEnabled = !!(row.restBreak && row.restBreak.enabled)
                              upsertRestContinuous = (row.restBreak && row.restBreak.continuousMinutes) || ''
                              upsertRestBreak = (row.restBreak && row.restBreak.breakMinutes) || ''
                              upsertRestTolerance = (row.restBreak && row.restBreak.toleranceMinutes) || ''
                              upsertPreferredBroadcastMode = row.preferredBroadcastMode || DEFAULT_PREFERRED_BROADCAST_MODE
                              upsertReassignPolicy = (row.autoAssign && row.autoAssign.reassignPolicy) || DEFAULT_REASSIGN_POLICY
                              upsertTurnoverMinutes = (row.turnover && row.turnover.minutes != null) ? String(row.turnover.minutes) : String(DEFAULT_TURNOVER_MINUTES)
                              upsertSmsNotifyEnabled = !(row.smsNotify && row.smsNotify.enabled === false)
                              upsertClassPassEmail = (row.classPass && row.classPass.email) || ''
                              upsertClassPassVenueId = (row.classPass && row.classPass.venueId) || ''
                              upsertClassPassPassword = (row.classPass && row.classPass.password) || ''
                              openHappyTime(row)
                              loadStoreResources(row.id)
                              isNew = false;
                              showUpsert = true
                            }
                            if(name === 'remark') {
                              openRemark()
                            }
                          }"
                        @enterSearch="selectData()"
                        @toNewPage="(pageObj) => {
                            tableDynamicData.pageNo = pageObj.pageNo
                            tableDynamicData.pageSize = pageObj.pageSize
                            selectData(true)
                          }"
    />

    <q-dialog :model-value="showUpsert" transition-hide="fade" no-backdrop-dismiss no-shake
              transition-show="fade" @hide="showUpsert = false">
      <q-card class="component-cask-dialog-judgement-std" style="max-width: 2000px !important">
        <h5 style="font-weight: 600!important; margin-left: .5rem !important;">
          {{ isNew ? $t('user_store.upsert.title_add') : $t('user_store.upsert.title_update') }}
        </h5>

        <div class="q-mx-sm" style="opacity: 0.5; width: 25rem; font-size: 0.85rem">
          <div v-if="isNew">
            {{ $t('user_store.upsert.admin_note') }}
          </div>
        </div>

        <q-separator class="component-separator-base" inset spaced="1rem"/>

        <div style="padding-top: .1rem">

        </div>

        <!-- 两列布局（同雇员编辑卡片）：左=门店基础信息（编辑态末尾附谷歌日历列表；新建时含时区与初始管理员），
             右=共享资源位 / 雇员休息规则 / 自动分配改派等配置块——行数多，塞在单列里会把弹窗拉得很长。
             右列仅编辑态存在，新建时自然退化为单列。no-wrap 强制并排，宽度由内容撑开 -->
        <div class="q-ma-md row no-wrap items-start" style="gap: 2rem;">

        <div style="flex: 1 1 auto; min-width: 24rem;">
        <div style="display: grid; grid-template-columns: max-content 1fr; gap: 1.2rem; align-items: center;">

          <h6 class="cask-litter-title-asterisk" style="white-space: nowrap;">{{ $t('user_store.upsert.field.name') }}&nbsp;:</h6>
          <q-input v-model="upsertName" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.name')"/>

          <h6 style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.external_name')
            }}&nbsp;:</h6>
          <q-input v-model="upsertExternalName" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional')"/>

          <h6 style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.external_name_zh')
            }}&nbsp;:</h6>
          <q-input v-model="upsertExternalNameZh" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional_zh')"/>

          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.address')
            }}&nbsp;:</h6>
          <q-input v-if="!isNew" v-model="upsertAddress" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional')"/>

          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.address_zh')
            }}&nbsp;:</h6>
          <q-input v-if="!isNew" v-model="upsertAddressZh" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional_zh')"/>

          <!-- 到店路线（电话 AI 用，后端存 yl_store.meta.directions）：顾客问怎么过来时 AI 照着念。中英文各一段——
               英文电话的提示词里不能有汉字，不能只写一段让模型现翻；每段最多 500 字，后端同样校验 -->
          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.directions')
            }}&nbsp;:</h6>
          <q-input v-if="!isNew" v-model="upsertDirectionsEn" type="textarea" borderless maxlength="500" counter
                   class="component-outline-input-textarea-grow directions-textarea"
                   :placeholder="t('user_store.placeholder.directions')"/>

          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.directions_zh')
            }}&nbsp;:</h6>
          <div v-if="!isNew">
            <q-input v-model="upsertDirectionsZh" type="textarea" borderless maxlength="500" counter
                     class="component-outline-input-textarea-grow directions-textarea"
                     :placeholder="t('user_store.placeholder.directions_zh')"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.upsert.directions_hint') }}
            </div>
          </div>

          <template v-if="!isNew">
            <template v-for="field in promptFields" :key="field">
              <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
                  $t('user_store.upsert.field.' + field)
                }}&nbsp;:</h6>
              <div>
                <q-input :ref="el => promptInputs[field] = el" :model-value="storePrompts[field]"
                         @update:model-value="onAiPromptInput(field, $event)"
                         type="textarea" borderless maxlength="2000" counter
                         class="component-outline-input-textarea-grow ai-prompt-textarea"
                         :placeholder="t('user_store.placeholder.' + field)"/>
                <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
                  {{ $t('user_store.upsert.' + field + '_hint') }}
                </div>
              </div>
            </template>
          </template>

          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.phone')
            }}&nbsp;:</h6>
          <q-input v-if="!isNew" v-model="upsertPhone" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional')"/>

          <!-- AI 电话：对客公布的 AI 接听号码；客户端展示门店电话时优先用它，空则回退上面的门店电话 -->
          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.ai_phone')
            }}&nbsp;:</h6>
          <div v-if="!isNew">
            <q-input v-model="upsertAiPhone" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.optional')"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.upsert.ai_phone_hint') }}
            </div>
          </div>

          <!-- 呼出电话：本店已购的 Twilio 号码，回访客户时作为主叫显示（先呼上面的门店电话、
               店员接起后桥接客户，两端看到的来电显示都是它）；空=本店不能发起回访 -->
          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.outbound_phone')
            }}&nbsp;:</h6>
          <div v-if="!isNew">
            <q-input v-model="upsertOutboundPhone" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.optional')"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.upsert.outbound_phone_hint') }}
            </div>
          </div>

          <!-- Google 评价链接：Google 商家资料「请求评价」里复制的链接。配了之后服务评价邮件与评价短信（系统开启时）
               都只用它、不再带站内问卷；空=用站内问卷链接 -->
          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.google_review_url')
            }}&nbsp;:</h6>
          <div v-if="!isNew">
            <q-input v-model="upsertGoogleReviewUrl" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.google_review_url')"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.upsert.google_review_url_hint') }}
            </div>
          </div>

          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important;">{{
              $t('user_store.upsert.field.desc')
            }}&nbsp;:</h6>
          <q-input v-if="!isNew" v-model="upsertDesc" class="component-outline-input-grow" dense outlined
                   :placeholder="t('user_store.placeholder.optional')"/>

          <!-- 门店自身谷歌日历列表（仅编辑态）：逐条添加/删除，样式同技能别名维护；
               门店 block 时除各雇员日历外同时屏蔽这些日历。放左列基础信息末尾，右列只留配置块 -->
          <h6 v-if="!isNew" style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.upsert.field.google_calendar_ids')
            }}&nbsp;:</h6>
          <div v-if="!isNew">
            <div class="q-mb-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.upsert.google_calendar_ids_hint') }}
            </div>
            <q-btn no-caps unelevated class="component-none-btn-mini-grow"
                   @click="addCalendarIdItem">
              <div class="row items-center justify-center">
                <q-icon name="fa-solid fa-plus" size="0.9rem"/>
                <div class="q-ml-xs" style="font-size: 0.85rem">
                  {{ $t('user_store.upsert.google_calendar_ids_add') }}
                </div>
              </div>
            </q-btn>

            <div v-if="upsertGoogleCalendarIdList.length === 0" class="q-mt-xs"
                 style="opacity: .5; font-size: .75rem;">
              {{ $t('user_store.upsert.google_calendar_ids_empty') }}
            </div>

            <div v-for="(calValue, calIndex) in upsertGoogleCalendarIdList" :key="calIndex"
                 class="row items-center q-mt-xs" style="gap: .5rem;">
              <q-input v-model="upsertGoogleCalendarIdList[calIndex]" class="component-outline-input-long-grow"
                       dense outlined :placeholder="t('user_store.placeholder.google_calendar_ids')"/>
              <q-btn no-caps unelevated class="component-none-btn-grow" @click="removeCalendarIdItem(calIndex)">
                <div class="row items-center">
                  <q-icon name="fa-solid fa-trash" size="1rem"/>
                </div>
              </q-btn>
            </div>
          </div>


          <!-- 新建专属：时区与初始管理员。留在左列同一个 grid 里，
               标签列宽才与上面的基础字段一致（各自独立 grid 会各算各的 max-content） -->
          <template v-if="isNew">
            <h6 style="white-space: nowrap; margin-left: 12px!important;">{{
                $t('user_store.upsert.field.timezone')
              }}&nbsp;:</h6>
            <q-select outlined clearable class="component-outline-input-grow"
                      dropdown-icon="fa-solid fa-caret-down"
                      popup-content-class="component-extra-card-std-limit"
                      clear-icon="fa-solid fa-xmark"
                      menu-anchor="bottom start" :menu-offset="[0, 5]"
                      v-model="upsertTimezone" :options="timezoneOptions">
            </q-select>

            <h6 class="cask-litter-title-asterisk" style="white-space: nowrap;">
              {{ $t('user_store.upsert.field.admin_mail') }}&nbsp;:</h6>
            <q-input v-model="upsertAdminMail" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.admin_mail')"/>

            <h6 style="white-space: nowrap; margin-left: 12px!important;">{{
                $t('user_store.upsert.field.admin_nick')
              }}&nbsp;:</h6>
            <q-input v-model="upsertAdminNickName" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.admin_nick')"/>

            <h6 class="cask-litter-title-asterisk" style="white-space: nowrap;">
              {{ $t('user_store.upsert.field.admin_role_name') }}&nbsp;:</h6>
            <q-input v-model="upsertAdminRoleName" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.admin_role_name')"/>

            <h6 class="cask-litter-title-asterisk" style="white-space: nowrap;">
              {{ $t('user_store.upsert.field.admin_role_code') }}&nbsp;:</h6>
            <q-input v-model="upsertAdminRoleCode" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.placeholder.admin_role_code')"/>
          </template>

        </div>
        </div>

        <!-- 右列：仅编辑态的配置块——共享资源位（可增删列表）、雇员休息规则、自动分配改派，放右侧避免把弹窗纵向拉长 -->
        <div v-if="!isNew" style="flex: 1 1 auto; min-width: 26rem;">
        <div style="display: grid; grid-template-columns: max-content 1fr; gap: 1.2rem; align-items: start;">

          <!-- 门店共享资源位：名称由用户自定义，数量为全店并发容量 -->
          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">
            {{ $t('user_store.resource.field') }}&nbsp;:</h6>
          <div>
            <div class="q-mb-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 28rem">
              {{ $t('user_store.resource.note') }}
            </div>
            <q-btn no-caps unelevated class="component-none-btn-mini-grow" @click="addResourceItem">
              <div class="row items-center justify-center">
                <q-icon name="fa-solid fa-plus" size="0.9rem"/>
                <div class="q-ml-xs" style="font-size: 0.85rem">
                  {{ $t('user_store.resource.add') }}
                </div>
              </div>
            </q-btn>

            <div v-if="upsertResourceList.length === 0" class="q-mt-xs"
                 style="opacity: .5; font-size: .75rem;">
              {{ $t('user_store.resource.empty') }}
            </div>

            <div v-for="(resourceItem, resourceIndex) in upsertResourceList"
                 :key="resourceItem.id || `new-${resourceIndex}`"
                 class="row items-center q-mt-xs" style="gap: .5rem;">
              <q-input v-model="resourceItem.resourceName" class="component-outline-input-grow" dense outlined
                       :placeholder="t('user_store.resource.name_placeholder')"/>
              <q-input v-model.number="resourceItem.capacity" mask="###"  min="0"
                       class="component-outline-input-std" dense outlined
                       :placeholder="t('user_store.resource.capacity_placeholder')"/>
              <q-btn no-caps unelevated class="component-none-btn-grow"
                     @click="requestRemoveResource(resourceIndex)">
                <q-icon name="fa-solid fa-trash" size="1rem"/>
              </q-btn>
            </div>
          </div>

          <!-- 雇员休息规则：连续工作超过上限后，在这段工作的未来侧圈出不接单时段（block_type = REST）。
               与其他字段同构：标签走左列 h6，输入框只带 placeholder -->
          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.rest.enabled')
            }}&nbsp;:</h6>
          <div>
            <q-checkbox class="q-ma-none" color="grey-10" size="37px" v-model="upsertRestEnabled" :val="true"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.rest.note') }}
            </div>
<!--            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">-->
<!--              {{ $t('user_store.rest.warn') }}-->
<!--            </div>-->
          </div>

          <template v-if="upsertRestEnabled">
            <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
                $t('user_store.rest.continuous')
              }}&nbsp;:</h6>
            <div>
              <div class="row items-center" style="gap: .5rem;">
                <q-input v-model="upsertRestContinuous" mask="####" class="component-outline-input-std" dense outlined/>
                <span style="opacity: .6; font-size: .85rem">{{ $t('user_store.rest.unit') }}</span>
              </div>
              <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
                {{ $t('user_store.rest.continuous_hint') }}
              </div>
            </div>

            <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
                $t('user_store.rest.break')
              }}&nbsp;:</h6>
            <div class="row items-center" style="gap: .5rem;">
              <q-input v-model="upsertRestBreak" mask="####" class="component-outline-input-std" dense outlined/>
              <span style="opacity: .6; font-size: .85rem">{{ $t('user_store.rest.unit') }}</span>
            </div>

            <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
                $t('user_store.rest.tolerance')
              }}&nbsp;:</h6>
            <div>
              <div class="row items-center" style="gap: .5rem;">
                <q-input v-model="upsertRestTolerance" mask="####" class="component-outline-input-std" dense outlined/>
                <span style="opacity: .6; font-size: .85rem">{{ $t('user_store.rest.unit') }}</span>
              </div>
              <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
                {{ $t('user_store.rest.tolerance_hint') }}
              </div>
            </div>
          </template>

          <!-- 整理时间（虚拟 block）：同一位技师两张单之间至少空这么久。只约束 AI 电话与本站预约；
               管理端指定技师排单不受限（提交前提示）、不指定技师时自动分配会避让；0 = 关闭。
               后端存 yl_store.meta.turnover.minutes，出参已是生效值（未配置按 5）；留空提交 = 清空配置回落默认 -->
          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.turnover.field')
            }}&nbsp;:</h6>
          <div>
            <div class="row items-center" style="gap: .5rem;">
              <q-input v-model="upsertTurnoverMinutes" mask="##" class="component-outline-input-std" dense outlined/>
              <span style="opacity: .6; font-size: .85rem">{{ $t('user_store.turnover.unit') }}</span>
            </div>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.turnover.hint') }}
            </div>
          </div>

          <!-- 预约变动短信：AI 电话 / 本站来源的预约被创建 / 修改 / 取消后给客户发 Twilio 短信，发件号是本店的 AI 电话。
               后端存 yl_store.meta.smsNotify.enabled，出参已是生效值（未配置按开） -->
          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.sms_notify.field')
            }}&nbsp;:</h6>
          <div>
            <q-checkbox class="q-ma-none" color="grey-10" size="37px" v-model="upsertSmsNotifyEnabled" :val="true"/>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.sms_notify.hint') }}
            </div>
          </div>

          <!-- 自动分配改派策略：自动分配为了给新单腾位时，能否挪动已分配、未开始的单。四选一、整块提交，
               后端存 yl_store.meta.autoAssign.reassignPolicy，未配置按 NONE（一律不改派）生效 -->
          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{
              $t('user_store.auto_assign.field')
            }}&nbsp;:</h6>
          <div>
            <div v-for="policy in reassignPolicyList" :key="policy" class="q-mb-xs">
              <q-radio v-model="upsertReassignPolicy" :val="policy" color="grey-10" size="37px"
                       :label="$t(`user_store.auto_assign.policy.${policy}.label`)"/>
              <div style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem; margin-left: 2.4rem">
                {{ $t(`user_store.auto_assign.policy.${policy}.hint`) }}
              </div>
            </div>
            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">
              {{ $t('user_store.auto_assign.note') }}
            </div>
          </div>

          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">
            {{ $t('user_store.preferred_broadcast.field') }}&nbsp;:
          </h6>
          <div>
            <div v-for="mode in preferredBroadcastModes" :key="mode" class="q-mb-xs">
              <q-radio v-model="upsertPreferredBroadcastMode" :val="mode" color="grey-10" size="37px"
                       :label="$t(`user_store.preferred_broadcast.mode.${mode}`)"/>
            </div>
          </div>

          <h6 class="offer-field-label">Happy Time&nbsp;:</h6>
          <div>
            <q-checkbox v-model="happyTime.enabled" class="q-ma-none" color="grey-10" size="37px"
                        :label="$t('user_store.happy_time.enabled')"/>
          </div>

          <template v-if="happyTime.enabled">
            <h6 class="offer-field-label"><label for="happy-max">{{ $t('user_store.happy_time.discount') }}&nbsp;:</label></h6>
            <div class="row items-center q-gutter-x-sm">
              <q-input for="happy-max" v-model="happyTime.maxPercentOff" type="number" step="any"
                       class="component-outline-input-std" outlined dense/>
              <span class="offer-unit">%</span>
            </div>
            <h6 class="offer-field-label"><label for="happy-capacity">{{ $t('user_store.happy_time.capacity') }}&nbsp;:</label></h6>
            <div class="row items-center q-gutter-x-sm">
              <q-input for="happy-capacity" v-model.number="happyTime.capacityPercent" type="number" min="1" max="100" step="1"
                       class="component-outline-input-std" outlined dense/>
              <span class="offer-unit">%</span>
            </div>
            <h6 class="offer-field-label"><label for="happy-services">{{ $t('user_store.happy_time.services') }}&nbsp;:</label></h6>
            <q-select for="happy-services" v-model="happyTime.skillIds" multiple use-chips emit-value map-options outlined dense
                      class="component-outline-input-grow offer-services" dropdown-icon="fa-solid fa-caret-down"
                      popup-content-class="component-extra-card-std-limit" menu-anchor="bottom start" :menu-offset="[0, 5]"
                      :options="happyTimeSkills" option-value="id" option-label="name" :loading="loadingHappyTimeSkills"/>
            <h6 class="offer-field-label"><label for="happy-dates">{{ $t('user_store.happy_time.excluded') }}&nbsp;:</label></h6>
            <q-input for="happy-dates" :model-value="(happyTime.excludedDates || []).join(', ')" outlined dense readonly
                     class="component-outline-input-grow">
              <template #append>
                <q-btn flat round dense class="component-none-btn-mini" icon="fa-regular fa-calendar"
                       :aria-label="$t('user_store.happy_time.excluded')">
                  <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                    <q-date v-model="happyTime.excludedDates" multiple mask="YYYY-MM-DD"/>
                  </q-popup-proxy>
                </q-btn>
              </template>
            </q-input>
          </template>
          <h6 class="offer-field-label">{{ $t('user_store.happy_time.no_show_cutoff') }}&nbsp;:</h6>
          <div>
            <cask-time-picker v-model="happyTime.noShowCutoff"/>
            <div class="offer-field-hint q-mt-xs">{{ $t('user_store.happy_time.no_show_cutoff_hint') }}</div>
          </div>

          <!-- ClassPass 直连：配了账号密码 + venue，该店的 block 就不再经谷歌日历，
               而是直接下发到 ClassPass（是否真的走直连还取决于后端 sync-mode）。
               三个字段各占一行网格，与上面的基础字段同构：标签走左列 h6，输入框只带 placeholder -->
<!--          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{-->
<!--              $t('user_store.classpass.email')-->
<!--            }}&nbsp;:</h6>-->
<!--          <div>-->
<!--            <q-input v-model="upsertClassPassEmail" class="component-outline-input-grow" dense outlined-->
<!--                     :placeholder="t('user_store.classpass.placeholder.email')"/>-->
<!--            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">-->
<!--              {{ $t('user_store.classpass.note') }}-->
<!--            </div>-->
<!--          </div>-->

<!--          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{-->
<!--              $t('user_store.classpass.password')-->
<!--            }}&nbsp;:</h6>-->
<!--          <div>-->
<!--            <q-input v-model="upsertClassPassPassword" class="component-outline-input-grow" dense outlined-->
<!--                     :placeholder="t('user_store.classpass.placeholder.password')"/>-->
<!--          </div>-->

<!--          <h6 style="white-space: nowrap; margin-left: 12px!important; align-self: flex-start;">{{-->
<!--              $t('user_store.classpass.venue_id')-->
<!--            }}&nbsp;:</h6>-->
<!--          <div>-->
<!--            <div class="row items-center" style="gap: .5rem;">-->
<!--              <q-input v-model="upsertClassPassVenueId" mask="##########"-->
<!--                       class="component-outline-input-std" dense outlined-->
<!--                       :placeholder="t('user_store.classpass.placeholder.venue_id')"/>-->
<!--              <q-btn no-caps unelevated class="component-none-btn-grow"-->
<!--                     :loading="classPassTesting" :disable="classPassTesting"-->
<!--                     @click="testClassPass">-->
<!--                <div class="row items-center">-->
<!--                  <q-icon name="fa-solid fa-plug-circle-check" size="0.9rem"/>-->
<!--                  <div class="q-ml-xs" style="font-size: 0.85rem">-->
<!--                    {{ classPassTesting ? $t('user_store.classpass.testing') : $t('user_store.classpass.test') }}-->
<!--                  </div>-->
<!--                </div>-->
<!--              </q-btn>-->
<!--            </div>-->
<!--            <div class="q-mt-xs" style="opacity: 0.5; font-size: 0.85rem; max-width: 24rem">-->
<!--              {{ $t('user_store.classpass.venue_hint') }}-->
<!--            </div>-->

<!--            &lt;!&ndash; 测试结果：venue 用来核对 id 填得对不对，人员列表用来配雇员绑定 &ndash;&gt;-->
<!--            <div v-if="classPassResult" class="q-mt-sm" style="font-size: .8rem;">-->
<!--              <div :style="{color: classPassResult.ok ? '#21ba45' : '#c10015'}">-->
<!--                {{ classPassResult.ok ? $t('user_store.classpass.test_ok')-->
<!--                  : ($t('user_store.classpass.test_fail') + ' : ' + (classPassResult.message || '')) }}-->
<!--              </div>-->
<!--              <div v-if="classPassResult.venues && classPassResult.venues.length"-->
<!--                   class="q-mt-xs" style="opacity: .7;">-->
<!--                <div>{{ $t('user_store.classpass.venues') }} :</div>-->
<!--                <div v-for="v in classPassResult.venues" :key="v.venueId" class="q-ml-sm">-->
<!--                  {{ v.venueId }} — {{ v.venueName }}<span v-if="v.timezone"> ({{ v.timezone }})</span>-->
<!--                </div>-->
<!--              </div>-->
<!--              <div v-if="classPassResult.practitioners && classPassResult.practitioners.length"-->
<!--                   class="q-mt-xs" style="opacity: .7;">-->
<!--                <div>{{ $t('user_store.classpass.practitioners') }} :</div>-->
<!--                <div v-for="pr in classPassResult.practitioners" :key="pr.id" class="q-ml-sm">-->
<!--                  {{ pr.id }} — {{ pr.name }}-->
<!--                </div>-->
<!--              </div>-->
<!--            </div>-->
<!--          </div>-->

        </div>
        </div>

        </div>


        <div class="row q-mt-xl q-mb-md justify-evenly">
          <q-btn class="shadow-1 component-full-btn-grow" no-caps unelevated @click="upsertData">
            {{ isNew ? $t('user_store.upsert.save_add') : $t('user_store.upsert.save_update') }}
          </q-btn>

          <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated @click="showUpsert = false">
            {{ $t('main_setting_cancel') }}
          </q-btn>

        </div>
      </q-card>
    </q-dialog>

    <cask-dialog-judgment v-model="showResourceDeleteConfirm"
                          :callback-method="confirmResourceDelete"
                          :dialog-judgment-data="{
                            title: $t('user_store.resource.delete_title'),
                            content: $t('user_store.resource.delete_warning', {name: resourceDeleteName}),
                            falseLabel: $t('user_store.resource.cancel'),
                            trueLabel: $t('user_store.resource.confirm')
                          }"/>

    <!-- 特殊备注配置：整体重建（保存覆盖旧配置，清空列表保存即全部删除） -->
    <q-dialog :model-value="showRemark" transition-hide="fade" no-backdrop-dismiss no-shake
              transition-show="fade" @hide="showRemark = false">
      <q-card class="component-cask-dialog-judgement-std" style="max-width: 2000px !important">
        <h5 style="font-weight: 600!important; margin-left: .5rem !important;">
          {{ $t('user_store.special_remark.title') }}
        </h5>

        <div class="q-mx-sm" style="opacity: 0.5; width: 25rem; font-size: 0.85rem">
          {{ $t('user_store.special_remark.note') }}
        </div>

        <q-separator class="component-separator-base" inset spaced="1rem"/>

        <div class="q-ma-md" style="min-width: 25rem">
          <q-btn no-caps unelevated class="component-none-btn-mini-grow"
                 @click="addRemarkItem">
            <div class="row items-center justify-center">
              <q-icon name="fa-solid fa-plus" size="0.9rem"/>
              <div class="q-ml-xs" style="font-size: 0.85rem">
                {{ $t('user_store.special_remark.add') }}
              </div>
            </div>
          </q-btn>

          <div v-if="remarkList.length === 0" class="q-mt-xs" style="opacity: .5; font-size: .75rem;">
            {{ $t('user_store.special_remark.empty') }}
          </div>

          <div v-for="(remarkValue, remarkIndex) in remarkList" :key="remarkIndex"
               class="row items-center q-mt-xs" style="gap: .5rem;">
            <q-input v-model="remarkList[remarkIndex]" class="component-outline-input-grow" dense outlined
                     :placeholder="t('user_store.special_remark.placeholder')"/>
            <q-btn no-caps unelevated class="component-none-btn-grow" @click="removeRemarkItem(remarkIndex)">
              <div class="row items-center">
                <q-icon name="fa-solid fa-trash" size="1rem"/>
              </div>
            </q-btn>
          </div>
        </div>

        <div class="row q-mt-xl q-mb-md justify-evenly">
          <q-btn class="shadow-1 component-full-btn-grow" no-caps unelevated @click="saveRemark">
            {{ $t('user_store.button.save') }}
          </q-btn>

          <q-btn class="shadow-1 component-outline-btn-grow" no-caps unelevated @click="showRemark = false">
            {{ $t('main_setting_cancel') }}
          </q-btn>
        </div>
      </q-card>
    </q-dialog>

  </div>
</template>


<script setup>
import {nextTick, onMounted, ref, watch} from "vue";
import {notifyTopPositive, notifyTopWarning} from "@/utils/notification-tools.js";
import {useI18n} from 'vue-i18n'
import CaskComplexTable from "@/ui/components/CaskComplexTable.vue";
import CaskTimePicker from "@/ui/components/CaskTimePicker.vue";
import CaskDialogJudgment from "@/ui/components/CaskDialogJudgment.vue";
import {tableStore, tableStoreOperation} from "@/tables/store.js";
import {classPassTestLogin, storeCreate, storeHappyTimeSkills, storeList, storeUpdate} from "@/api/store.js";
import {bookSpecialRemarkCreate, bookSpecialRemarkListSimple} from "@/api/book.js";
import {storeResourceDelete, storeResourceList, storeResourceSave} from "@/api/store-resource.js";
import {CommonStatusEnum, TimezoneOptEnum} from "@/constants/enums/common.js";


const {t, locale} = useI18n()
const selectId = ref("")
const selectName = ref("")
const selectPhone = ref("")

function clearSearch() {
  selectId.value = ""
  selectName.value = ""
  selectPhone.value = ""
}

// create/update
const showUpsert = ref(false)
const isNew = ref(false)
const upsertName = ref("")
const upsertExternalName = ref("")
const upsertExternalNameZh = ref("")
const upsertAddress = ref("")
const upsertAddressZh = ref("")
// 到店路线（电话 AI 用）：中英文各一段；仅编辑时可维护，创建不提供该字段
const upsertDirectionsEn = ref("")
const upsertDirectionsZh = ref("")
// 各渠道独立加载、校验和清空，旧门店不从电话复制数字人提示词。
const promptFields = ['ai_prompt', 'reception_ai_prompt']
const storePrompts = ref({ai_prompt: '', reception_ai_prompt: ''})
const promptInputs = {}

/**
 * 只留英文键盘打得出的字符：可见 ASCII、换行、Tab。从文档粘进来的英文常带弯引号、长短破折号、省略号、特殊空格，
 * 中文输入法的全角状态会打出全角字母和标点——这些先换成对应的 ASCII，其余（汉字等）直接去掉。
 */
function toEnglishOnly(text) {
  return String(text ?? '')
      .replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u3002/g, '.')
      .replace(/[\u00A0\u2002-\u200A\u202F\u3000]/g, ' ')
      .replace(/[^\x20-\x7E\n\t]/g, '')
}

// 去掉了非英文字符时提示一下（连续输入时 3 秒内只提示一次）
let aiPromptWarnedAt = 0

function onAiPromptInput(field, value) {
  const raw = String(value ?? '')
  const clean = toEnglishOnly(raw)
  storePrompts.value[field] = clean
  if (clean === raw) {
    return
  }
  if (Date.now() - aiPromptWarnedAt > 3000 && clean.length < raw.length) {
    aiPromptWarnedAt = Date.now()
    notifyTopWarning(t('user_store.upsert.ai_prompt_english_only'))
  }
  // 滤掉后若与上一次的值相同，QInput 不会重渲染，输入框里还留着刚打的字：直接改原生元素，光标放回原处
  const el = promptInputs[field]?.getNativeElement?.()
  const caret = el && typeof el.selectionStart === 'number' ? toEnglishOnly(raw.slice(0, el.selectionStart)).length : null
  nextTick(() => {
    if (!el || el.value === clean) {
      return
    }
    el.value = clean
    if (caret !== null && el === document.activeElement) {
      el.setSelectionRange(caret, caret)
    }
  })
}
const upsertPhone = ref("")
// 呼出电话：回访客户时先拨通的本店号码（电话需求页「拨打电话」用）
const upsertAiPhone = ref("")
const upsertOutboundPhone = ref("")
// Google 评价链接（服务评价邮件与评价短信都只用它）；空=用站内问卷链接
const upsertGoogleReviewUrl = ref("")
const upsertDesc = ref("")
// 门店自身谷歌日历 id 列表（门店 block 时一并屏蔽）；仅编辑时可维护，创建不提供该字段
const upsertGoogleCalendarIdList = ref([])
// 雇员休息规则。三个数值互相制约（休息时长必须大于可忽略间隙），故整块提交、由后端统一校验
const upsertRestEnabled = ref(false)
const upsertRestContinuous = ref("")
const upsertRestBreak = ref("")
const upsertRestTolerance = ref("")
// 自动分配改派策略（三态单选）：后端未配置时按 NONE 生效，出参已是生效值，这里只做兜底
const DEFAULT_REASSIGN_POLICY = 'NONE'
// NEW_ONLY（只排新单）：同 NONE，另外新单进来时不顺带安置已有的待分配单（2026-11-09）
const reassignPolicyList = ['FREE', 'KEEP_SPECIAL', 'NONE', 'NEW_ONLY']
const upsertReassignPolicy = ref(DEFAULT_REASSIGN_POLICY)
const defaultHappyTime = () => ({enabled: false, maxPercentOff: 30, capacityPercent: 50, skillIds: [], excludedDates: [], noShowCutoff: "22:00"})
const happyTime = ref(defaultHappyTime())
const happyTimeSkills = ref([])
const loadingHappyTimeSkills = ref(false)
let initialHappyTime = ''

function openHappyTime(row) {
  const settings = row.happyTime || defaultHappyTime()
  happyTime.value = {...defaultHappyTime(), ...settings, skillIds: [...settings.skillIds], excludedDates: [...settings.excludedDates]}
  initialHappyTime = JSON.stringify(happyTime.value)
  happyTimeSkills.value = []
  loadingHappyTimeSkills.value = true
  storeHappyTimeSkills(row.id).then(res => {
    if (row.id === updateId.value) happyTimeSkills.value = res?.data?.data || []
  }).finally(() => {
    if (row.id === updateId.value) loadingHappyTimeSkills.value = false
  })
}
const DEFAULT_PREFERRED_BROADCAST_MODE = 'ALL_CHANGES'
const preferredBroadcastModes = [DEFAULT_PREFERRED_BROADCAST_MODE, 'NEW_ONLY']
const upsertPreferredBroadcastMode = ref(DEFAULT_PREFERRED_BROADCAST_MODE)
// 整理时间（分钟）：出参已是生效值（未配置按 5），这里只做兜底；留空提交 null = 清空配置回落默认，填 0 = 关闭
const DEFAULT_TURNOVER_MINUTES = 5
const upsertTurnoverMinutes = ref(String(DEFAULT_TURNOVER_MINUTES))
// 预约变动短信开关（后端未配置按开生效）
const upsertSmsNotifyEnabled = ref(true)
// ClassPass 直连凭据。口令按普通字段处理（出参原样回传），三个框语义一致：留空即清空
const upsertClassPassEmail = ref("")
const upsertClassPassPassword = ref("")
const upsertClassPassVenueId = ref("")
const classPassTesting = ref(false)
const classPassResult = ref(null)
const upsertResourceList = ref([])
const loadedResourceSignature = ref('[]')
const showResourceDeleteConfirm = ref(false)
const resourceDeleteIndex = ref(-1)
const resourceDeleteName = ref('')

/**
 * 测试 ClassPass 凭据是否可用。
 * 口令输入框留空时后端会用已保存的那份复验——改完邮箱或 venue 想复核一次，不必重敲口令。
 * 探测失败（密码错、对方不可达）走 data.ok=false，不是 HTTP 错误，所以这里不用 catch 分支判断。
 */
function testClassPass() {
  classPassTesting.value = true
  classPassResult.value = null
  classPassTestLogin({
    storeId: updateId.value,
    email: upsertClassPassEmail.value,
    password: upsertClassPassPassword.value,
    venueId: Number(upsertClassPassVenueId.value) || null,
  }).then(res => {
    // 拦截器返回的是整个 axios response：res.data 是接口信封，业务数据在 res.data.data
    // （信封层还有 status/message，直接取 res.data 会拿到一个没有 ok 字段的对象，永远显示失败）
    if (!res || !res.data) {
      // 登录态失效/后端异常时拦截器已经弹过提示，这里只把结果区收起来
      classPassResult.value = null
      return
    }
    classPassResult.value = res.data.data || {ok: false, message: 'no response'}
  }).finally(() => {
    classPassTesting.value = false
  })
}

function addCalendarIdItem() {
  upsertGoogleCalendarIdList.value.push('')
}

function removeCalendarIdItem(calIndex) {
  upsertGoogleCalendarIdList.value.splice(calIndex, 1)
}

// 资源位与门店字段是两个独立接口：用签名比对，无改动就不发资源保存请求，
// 避免「只改了门店电话」也去写资源表、以及门店保存失败时留下多余的部分写入
function resourceSignature(list) {
  return JSON.stringify((list || []).map(item =>
      [item.id || '', (item.resourceName || '').trim(), item.capacity]))
}

function loadStoreResources(storeId) {
  upsertResourceList.value = []
  loadedResourceSignature.value = resourceSignature([])
  storeResourceList(storeId).then(res => {
    if (!res || !res.data) {
      return
    }
    upsertResourceList.value = (res.data.data || []).map(item => ({...item}))
    loadedResourceSignature.value = resourceSignature(upsertResourceList.value)
  })
}

function addResourceItem() {
  upsertResourceList.value.push({id: null, resourceName: '', capacity: 1})
}

function requestRemoveResource(index) {
  const item = upsertResourceList.value[index]
  if (!item || !item.id) {
    upsertResourceList.value.splice(index, 1)
    return
  }
  resourceDeleteIndex.value = index
  resourceDeleteName.value = item.resourceName || ''
  showResourceDeleteConfirm.value = true
}

function confirmResourceDelete(confirmed) {
  showResourceDeleteConfirm.value = false
  if (!confirmed || resourceDeleteIndex.value < 0) {
    return
  }
  const item = upsertResourceList.value[resourceDeleteIndex.value]
  if (!item || !item.id) {
    return
  }
  storeResourceDelete(item.id, updateId.value).then(res => {
    if (!res || !res.data) {
      return
    }
    upsertResourceList.value.splice(resourceDeleteIndex.value, 1)
    // 删除已即时落库，同步基线签名，否则之后保存会把未改动的资源再写一遍
    loadedResourceSignature.value = resourceSignature(upsertResourceList.value)
    resourceDeleteIndex.value = -1
    notifyTopPositive(t('user_store.resource.delete_success'))
  })
}
const upsertTimezone = ref(null)
const upsertAdminMail = ref("")
const upsertAdminNickName = ref("")
const upsertAdminRoleName = ref("")
const upsertAdminRoleCode = ref("")
const timezoneOptions = ref(TimezoneOptEnum.toSelectForm())

const updateId = ref("")

function clearUpsertParam() {
  upsertName.value = ""
  upsertExternalName.value = ""
  upsertExternalNameZh.value = ""
  upsertAddress.value = ""
  upsertAddressZh.value = ""
  upsertDirectionsEn.value = ""
  upsertDirectionsZh.value = ""
  for (const field of promptFields) storePrompts.value[field] = ''
  upsertPhone.value = ""
  upsertAiPhone.value = ""
  upsertOutboundPhone.value = ""
  upsertGoogleReviewUrl.value = ""
  upsertDesc.value = ""
  upsertGoogleCalendarIdList.value = []
  upsertRestEnabled.value = false
  upsertRestContinuous.value = ""
  upsertRestBreak.value = ""
  upsertRestTolerance.value = ""
  upsertReassignPolicy.value = DEFAULT_REASSIGN_POLICY
  upsertPreferredBroadcastMode.value = DEFAULT_PREFERRED_BROADCAST_MODE
  upsertTurnoverMinutes.value = String(DEFAULT_TURNOVER_MINUTES)
  upsertSmsNotifyEnabled.value = true
  upsertClassPassEmail.value = ""
  upsertClassPassPassword.value = ""
  upsertClassPassVenueId.value = ""
  classPassTesting.value = false
  classPassResult.value = null
  upsertResourceList.value = []
  loadedResourceSignature.value = '[]'
  upsertTimezone.value = null
  upsertAdminMail.value = ""
  upsertAdminNickName.value = ""
  upsertAdminRoleName.value = ""
  upsertAdminRoleCode.value = ""
}

const tableData = ref([])
const tableDynamicData = ref(
    {
      inLoading: true,
      pageNo: 1,
      pageSize: 10,
      dataSum: 0,
    }
)

function upsertData() {
  if (!upsertName.value) {
    notifyTopWarning(t('validation.insufficient_parameters'))
    return;
  }

  if (isNew.value) {
    if (!upsertAdminMail.value || !upsertAdminRoleName.value || !upsertAdminRoleCode.value) {
      notifyTopWarning(t('validation.insufficient_parameters'))
      return;
    }
    const body = {
      name: upsertName.value,
      externalName: upsertExternalName.value,
      externalNameZh: upsertExternalNameZh.value,
      address: upsertAddress.value,
      addressZh: upsertAddressZh.value,
      phone: upsertPhone.value,
      aiPhone: upsertAiPhone.value,
      outboundPhone: upsertOutboundPhone.value,
      // 传空串=清空（后端 null 才视为不修改）
      googleReviewUrl: upsertGoogleReviewUrl.value,
      description: upsertDesc.value,
      timezone: upsertTimezone.value ? upsertTimezone.value.value : null,
      adminMail: upsertAdminMail.value,
      adminNickName: upsertAdminNickName.value,
      adminRoleName: upsertAdminRoleName.value,
      adminRoleCode: upsertAdminRoleCode.value,
    }
    storeCreate(body).then(res => {
      if (!res || !res.data) {
        return
      }
      clearUpsertParam()
      showUpsert.value = false
      notifyTopPositive(t('user_store.notify.create_success'))
      selectData(true)
    })
  } else {
    if (!updateId.value) {
      notifyTopWarning(t('validation.insufficient_parameters'))
      return;
    }
    const body = {
      name: upsertName.value,
      externalName: upsertExternalName.value,
      externalNameZh: upsertExternalNameZh.value,
      address: upsertAddress.value,
      addressZh: upsertAddressZh.value,
      phone: upsertPhone.value,
      aiPhone: upsertAiPhone.value,
      outboundPhone: upsertOutboundPhone.value,
      // 传空串=清空（后端 null 才视为不修改）
      googleReviewUrl: upsertGoogleReviewUrl.value,
      description: upsertDesc.value,
      // 始终传数组=整体覆盖：空数组即清空（后端 null 才视为不修改）
      googleCalendarIdList: upsertGoogleCalendarIdList.value,
      // 整块提交：三个数值互相制约，逐字段合并会让后端校验落在一个半新半旧的组合上
      restBreak: {
        enabled: upsertRestEnabled.value,
        continuousMinutes: Number(upsertRestContinuous.value) || 0,
        breakMinutes: Number(upsertRestBreak.value) || 0,
        toleranceMinutes: Number(upsertRestTolerance.value) || 0,
      },
      ...(JSON.stringify(happyTime.value) !== initialHappyTime && {
        happyTime: {...happyTime.value, excludedDates: happyTime.value.excludedDates || []},
      }),
      preferredBroadcastMode: upsertPreferredBroadcastMode.value,
      // 整块提交；后端不传才是「不改」，空串=清空回落默认
      autoAssign: {
        reassignPolicy: upsertReassignPolicy.value,
      },
      // 整块提交：留空 = 清空配置（后端回落默认 5），填 0 = 关闭，其余 0~60 由后端校验
      turnover: {
        minutes: String(upsertTurnoverMinutes.value ?? '').trim() === '' ? null : Number(upsertTurnoverMinutes.value),
      },
      // 整块提交：true / false（后端未配置按开生效）
      smsNotify: {
        enabled: !!upsertSmsNotifyEnabled.value,
      },
      // 整块提交：留空 = 清空那一段（后端去首尾空白、空串存 null）
      directions: {
        en: upsertDirectionsEn.value,
        zh: upsertDirectionsZh.value,
      },
      // 空串 = 清空（后端 null 才视为不修改）
      aiPrompt: toEnglishOnly(storePrompts.value.ai_prompt),
      receptionAiPrompt: toEnglishOnly(storePrompts.value.reception_ai_prompt),
      classPass: {
        email: upsertClassPassEmail.value,
        // 编辑态已带回原值，留空就是操作者真的要清空（后端空串=清空、null=不变）
        password: upsertClassPassPassword.value,
        // 留空 -> 0 表示清空（后端把 <=0 归一成 null）
        venueId: Number(upsertClassPassVenueId.value) || 0,
      },
    }
    const normalizedResources = upsertResourceList.value.map(item => ({
      id: item.id || null,
      resourceName: (item.resourceName || '').trim(),
      // 清空数量输入框拿到的是空串，Number('') === 0 会被静默存成「停用该资源」，这里必须先挡掉
      capacity: (item.capacity === '' || item.capacity === null || item.capacity === undefined)
          ? null : Number(item.capacity),
    }))
    const resourceNames = normalizedResources.map(item => item.resourceName.toLowerCase())
    if (normalizedResources.some(item => !item.resourceName || !Number.isInteger(item.capacity) || item.capacity < 0)
        || new Set(resourceNames).size !== resourceNames.length) {
      notifyTopWarning(t('user_store.resource.invalid'))
      return
    }
    // 资源位先在后端事务内校验并保存（删除不走此接口，必须逐项二次确认）；无改动则整个跳过。
    const resourcesChanged = resourceSignature(normalizedResources) !== loadedResourceSignature.value
    const savedResources = resourcesChanged
        ? storeResourceSave({resourceList: normalizedResources}, updateId.value)
        : Promise.resolve(true)
    savedResources.then(resourceRes => {
      if (!resourceRes || (resourcesChanged && !resourceRes.data)) {
        return null
      }
      if (resourcesChanged) {
        loadedResourceSignature.value = resourceSignature(normalizedResources)
      }
      return storeUpdate(updateId.value, body)
    }).then(res => {
      if (!res || !res.data) {
        return
      }
      clearUpsertParam()
      showUpsert.value = false
      notifyTopPositive(t('user_store.notify.update_success'))
      selectData(true)
    })
  }
}

// 特殊备注配置（按行门店整体重建：打开时拉取现有备注，保存时全量覆盖）
const showRemark = ref(false)
const remarkList = ref([])

function openRemark() {
  bookSpecialRemarkListSimple().then(res => {
    if (!res || !res.data) {
      return
    }
    remarkList.value = res.data.data || []
    showRemark.value = true
  })
}

function addRemarkItem() {
  remarkList.value.push('')
}

function removeRemarkItem(remarkIndex) {
  remarkList.value.splice(remarkIndex, 1)
}

function saveRemark() {
  bookSpecialRemarkCreate({contents: remarkList.value}).then(res => {
    if (!res || !res.data) {
      return
    }
    showRemark.value = false
    notifyTopPositive(t('user_store.special_remark.notify_success'))
  })
}

// 默认从第一页开始查询；行操作后刷新时传 keepPage = true 保持当前页
function selectData(keepPage = false) {
  if (!keepPage) {
    tableDynamicData.value.pageNo = 1
  }
  tableDynamicData.value.inLoading = true
  const param = {
    id: selectId.value,
    name: selectName.value,
    phone: selectPhone.value,
    pageNo: tableDynamicData.value.pageNo, pageSize: tableDynamicData.value.pageSize,
  }
  storeList(param).then(res => {
    if (!res || !res.data || !res.data.data) {
      tableDynamicData.value.inLoading = false
      return
    }
    const thisData = res.data.data.records
    tableDynamicData.value.dataSum = res.data.data.total
    thisData.forEach(data => {
      const statusEnum = CommonStatusEnum.fromCode(data.status)
      data.statusName = statusEnum.name
      data.statusNameWebColorName = statusEnum.color
      // 未匹配到预设时区时直接展示原始值
      const timezoneEnum = TimezoneOptEnum.fromCode(data.timezone)
      data.timezoneName = timezoneEnum ? timezoneEnum.name : (data.timezone || '')
      data.updateOp = true
      data.remarkOp = true
    })
    tableData.value = thisData
    tableDynamicData.value.inLoading = false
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
.offer-field-label {
  margin-left: 12px !important;
  align-self: center;
  max-width: 12rem;
}

.offer-unit {
  font-size: .85rem;
  opacity: .6;
}

.offer-field-hint {
  max-width: 24rem;
  font-size: .85rem;
  opacity: .5;
}

.offer-services {
  :deep(.q-field__control), :deep(.q-field__native) {
    height: auto !important;
    min-height: 2.4rem;
  }
}

// 到店路线：两三句话的长度，用不着通用长文本框的 16rem
:deep(.directions-textarea textarea) {
  height: 6rem;
  line-height: 1.45;
}

// 自定义提示词：可能是几条规则，比路线高一些
:deep(.ai-prompt-textarea textarea) {
  height: 9rem;
  line-height: 1.45;
}
</style>
