import axios from 'axios'
import Qs from 'qs'
import {notifyTopWarning} from "@/utils/notification-tools";
import {i18n} from '@/i18n';
import router, {backToLogin} from '@/router'
import {useGlobalStateStore} from "@/utils/global-state.js";

const t = i18n.global.t
const BASE_ADD = import.meta.env.VITE_APP_BASE_ADD

// 登录态相关接口不携带租户/门店信息
const TENANT_FREE_URLS = ['/user/login', '/user/logout', '/user/isLogin', "/user/m"]
const CANCELLATION_ERRORS = {
    'cancelReason.freeCancellationAvailable': [
        'Free cancellation is still available',
        'The appointment is at least 24 hours away. If the customer asked to cancel, choose “Customer requested free cancellation”. If the store is cancelling, choose “Cancelled by store”.'
    ],
    'cancelReason.freeCancellationEnded': ['The free cancellation period has ended'],
    'cancelReason.arrivalGracePeriod': ['Please allow the 15-minute arrival grace period']
}

const requestConfig = config => {
    const globalState = useGlobalStateStore()
    if (globalState.loginToken) {
        config.headers.set('Yl-Token', globalState.loginToken)
    }
    const url = config.url || ''
    if (TENANT_FREE_URLS.some(path => url.startsWith(path))) {
        return config
    }
    const userData = globalState.userData
    if (userData && userData.tenantId) {
        config.headers['X-Tenant-Id'] = userData.tenantId
    }
    if (userData && userData.storeId) {
        config.headers['X-Store-Id'] = userData.storeId
    }
    return config
}


const responseConfig = response => {
    if (response && 200 === response.status) {
        const serverData = response.data
        let bizStatus = 0
        if (serverData instanceof Object) {
            bizStatus = serverData.status
            if (600 === bizStatus) {
                notifyTopWarning(t('no_login'))
                // 响应拦截器有独立作用域，需在此重新获取 store（不能复用 requestConfig 内的局部变量）
                useGlobalStateStore().updateLoginToken(null)
                backToLogin(router)
                return null
            }
            if (400 === bizStatus) {
                notifyTopWarning(t('error_request'))
                return null
            }
            if (bizStatus >= 500) {
                const message = serverData.message
                const url = response.config.url || ''
                const cancellationRequest = url.startsWith('/book/cancel-quote/') || url.startsWith('/book/delete/')
                const translatedError = cancellationRequest && Object.entries(CANCELLATION_ERRORS).find(([key, legacyMessages]) =>
                    legacyMessages.includes(message) || message === t(key, {}, {locale: 'en'}))
                notifyTopWarning(translatedError ? t(translatedError[0]) : message, cancellationRequest ? 10000 : undefined)
                return null
            }
        }
    } else {
        notifyTopWarning(t('error_request'))
        return null
    }
    return response;
}


const responseErrorConfig = error => {
    if (error.status === 429) {
        notifyTopWarning(t('error_request_429'))
    } else {
        notifyTopWarning(t('error_request'))
    }
    return undefined
}


const serviceShiro = axios.create({
    baseURL: BASE_ADD,
    // allow cookies (Set-Cookie) to be stored when server responds
    // required when backend and frontend are on different origins and server
    // sends cookies for authentication/session
    withCredentials: true,
    timeout: 20000,
    // axios 1.x 取的是 paramsSerializer.serialize；写成 paramsSerializer.paramsSerializer 会被静默忽略，
    // 数组会退化成 a[]=1&a[]=2，后端 List 入参（如 /book/list 的 statusList/sourceList）无法绑定。
    // skipNulls 保持与 axios 默认行为一致：null 参数不上送（后端 <if> 按缺省处理）
    paramsSerializer: {
        serialize: function (params) {
            return Qs.stringify(params, {arrayFormat: 'repeat', skipNulls: true})
        }
    }
})

serviceShiro.interceptors.request.use(requestConfig)
serviceShiro.interceptors.response.use(responseConfig, responseErrorConfig)


export {
    serviceShiro
}
