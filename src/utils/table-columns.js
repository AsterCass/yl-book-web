import {onBeforeUnmount, ref} from 'vue'

const PREFIX = 'yl-book:table-columns:'

export function clearTableColumnSettings() {
    for (const key of Object.keys(localStorage)) {
        if (key.startsWith(PREFIX)) {
            localStorage.removeItem(key)
        }
    }
}

export function useTableColumns(tableName, columns) {
    const key = PREFIX + tableName

    function readColumns() {
        let saved
        try {
            saved = JSON.parse(localStorage.getItem(key))
        } catch {
            // 缓存损坏时按默认列展示
        }
        // 只匹配当前表的列名，新增列沿用自己的默认值。
        const visible = columns.filter(({name, defaultVisible}) =>
            typeof saved?.[name] === 'boolean' ? saved[name] : defaultVisible !== false)
        if (visible.length) {
            return visible.map(col => col.name)
        }
        // 如果上次唯一显示的列已被移除，恢复默认列。
        const defaults = columns.filter(col => col.defaultVisible !== false)
        return (defaults.length ? defaults : columns.slice(0, 1)).map(col => col.name)
    }

    const visibleColumns = ref(readColumns())

    function setColumnVisible(name, visible) {
        const selected = new Set(visibleColumns.value)
        if (visible) {
            selected.add(name)
        } else {
            selected.delete(name)
        }
        visibleColumns.value = [...selected]
        const settings = Object.fromEntries(columns.map(col => [col.name, selected.has(col.name)]))
        try {
            localStorage.setItem(key, JSON.stringify(settings))
        } catch (error) {
            console.warn('无法保存表格列设置，本次调整仅在当前页面生效', error)
        }
    }

    // 其他标签页修改列设置或退出登录时，同步当前页的勾选状态。
    function onStorage(event) {
        if (event.key === key || event.key === null) {
            visibleColumns.value = readColumns()
        }
    }
    window.addEventListener('storage', onStorage)
    onBeforeUnmount(() => window.removeEventListener('storage', onStorage))

    return {visibleColumns, setColumnVisible}
}
