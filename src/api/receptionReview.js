import {serviceShiro} from '@/utils/request.js'

const base = '/book/reception-review'
export const reviewList = params => serviceShiro.get(base + '/list', {params})
export const reviewDetail = id => serviceShiro.get(base + '/' + encodeURIComponent(id))
export const reviewEditForm = id => serviceShiro.get(base + '/ops/' + encodeURIComponent(id))
export const reviewSave = (id, body) => serviceShiro.post(base + '/ops/' + encodeURIComponent(id), body)
export const reviewRejudge = (id, editVersion) => serviceShiro.post(base + '/rejudge/' + encodeURIComponent(id), null, {params: {editVersion}})
export const mediaDevices = () => serviceShiro.get(base + '/media/devices')
export const mediaLookup = params => serviceShiro.get(base + '/media/lookup', {params})
