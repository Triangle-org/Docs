import {useState} from 'react'
import Link from 'next/link'
import {useRouter} from 'next/router'
import clsx from 'clsx'
import {AnimatePresence, motion, useIsPresent} from 'framer-motion'
import {useIsInsideMobileNavigation} from '@/components/MobileNavigation'
import {useSectionStore} from '@/components/SectionProvider'
import {Tag} from '@/components/Tag'
import {remToPx} from '@/lib/remToPx'

function useInitialValue(value, condition = true) {
    let [initialValue] = useState(value)
    return condition ? initialValue : value
}

function TopLevelNavItem({href, children}) {
    return (
        <li className="md:hidden">
            <Link
                href={href}
                className="block py-1 text-sm text-zinc-600 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
            >
                {children}
            </Link>
        </li>
    )
}

function NavLink({href, tag, active, isAnchorLink = false, children}) {
    return (
        <Link
            href={href}
            aria-current={active ? 'page' : undefined}
            className={clsx(
                'flex justify-between gap-2 py-1 pr-3 text-sm transition',
                isAnchorLink ? 'pl-7' : 'pl-4',
                active
                    ? 'text-zinc-900 dark:text-white'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
            )}
        >
            <span className="truncate">{children}</span>
            {tag && (
                <Tag variant="small" color="zinc">
                    {tag}
                </Tag>
            )}
        </Link>
    )
}

function VisibleSectionHighlight({group, pathname}) {
    let [sections, visibleSections] = useInitialValue(
        [
            useSectionStore((s) => s.sections),
            useSectionStore((s) => s.visibleSections),
        ],
        useIsInsideMobileNavigation()
    )

    let isPresent = useIsPresent()
    let firstVisibleSectionIndex = Math.max(
        0,
        [{id: '_top'}, ...sections].findIndex(
            (section) => section.id === visibleSections[0]
        )
    )
    let itemHeight = remToPx(2)
    let height = isPresent
        ? Math.max(1, visibleSections.length) * itemHeight
        : itemHeight
    let top =
        group.links.findIndex((link) => link.href === pathname) * itemHeight +
        firstVisibleSectionIndex * itemHeight

    return (
        <motion.div
            layout
            initial={{opacity: 0}}
            animate={{opacity: 1, transition: {delay: 0.2}}}
            exit={{opacity: 0}}
            className="absolute inset-x-0 top-0 bg-zinc-800/2.5 will-change-transform dark:bg-white/2.5"
            style={{borderRadius: 8, height, top}}
        />
    )
}

function ActivePageMarker({group, pathname}) {
    let itemHeight = remToPx(2)
    let offset = remToPx(0.25)
    let activePageIndex = group.links.findIndex((link) => link.href === pathname)
    let top = offset + activePageIndex * itemHeight

    return (
        <motion.div
            layout
            className="absolute left-2 h-6 w-px bg-emerald-500"
            initial={{opacity: 0}}
            animate={{opacity: 1, transition: {delay: 0.2}}}
            exit={{opacity: 0}}
            style={{top}}
        />
    )
}

function NavigationGroup({group, className}) {
    // If this is the mobile navigation then we always render the initial
    // state, so that the state does not change during the close animation.
    // The state will still update when we re-open (re-render) the navigation.
    let isInsideMobileNavigation = useIsInsideMobileNavigation()
    let [router, sections] = useInitialValue(
        [useRouter(), useSectionStore((s) => s.sections)],
        isInsideMobileNavigation
    )

    let activeParent = group.links.find((link) =>
        link.href === router.pathname || link.children?.some((child) => child.href === router.pathname)
    )
    let isActiveGroup = Boolean(activeParent)

    return (
        <li className={clsx('relative mt-6', className)}>
            <motion.h2
                layout="position"
                className="text-xs font-semibold text-zinc-900 dark:text-white"
            >
                {group.title}
            </motion.h2>
            <div className="relative mt-3 pl-2">
                <AnimatePresence initial={!isInsideMobileNavigation}>
                    {isActiveGroup && router.pathname === activeParent?.href && (
                        <VisibleSectionHighlight group={group} pathname={activeParent.href}/>
                    )}
                </AnimatePresence>
                <motion.div
                    layout
                    className="absolute inset-y-0 left-2 w-px bg-zinc-900/10 dark:bg-white/5"
                />
                <AnimatePresence initial={false}>
                    {isActiveGroup && (
                        <ActivePageMarker group={group} pathname={activeParent.href}/>
                    )}
                </AnimatePresence>
                <ul role="list" className="border-l border-transparent">
                    {group.links.map((link) => (
                        <motion.li key={link.href} layout="position" className="relative">
                            <NavLink href={link.href} active={link.href === router.pathname}>
                                {link.title}
                            </NavLink>
                            {link.children && activeParent?.href === link.href && (
                                <ul role="list" className="mb-2 ml-3 border-l border-zinc-900/10 pl-1 dark:border-white/10">
                                    {link.children.map((child) => (
                                        <li key={child.href}>
                                            <NavLink href={child.href} active={child.href === router.pathname}>
                                                {child.title}
                                            </NavLink>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <AnimatePresence mode="popLayout" initial={false}>
                                {link.href === router.pathname && sections.length > 0 && (
                                    <motion.ul
                                        role="list"
                                        initial={{opacity: 0}}
                                        animate={{
                                            opacity: 1,
                                            transition: {delay: 0.1},
                                        }}
                                        exit={{
                                            opacity: 0,
                                            transition: {duration: 0.15},
                                        }}
                                    >
                                        {sections.map((section) => (
                                            <li key={section.id}>
                                                <NavLink
                                                    href={`${link.href}#${section.id}`}
                                                    tag={section.tag}
                                                    isAnchorLink
                                                >
                                                    {section.title}
                                                </NavLink>
                                            </li>
                                        ))}
                                    </motion.ul>
                                )}
                            </AnimatePresence>
                        </motion.li>
                    ))}
                </ul>
            </div>
        </li>
    )
}

export const navigation = [
    {
        title: 'Введение',
        links: [
            {title: 'Обзор', href: '/'},
            {title: 'Быстрый старт', href: '/quickstart'},
            {title: 'Архитектура', href: '/architecture'},
            {title: 'Установка', href: '/install'},
            {title: 'Безопасность', href: '/security'},
        ],
    },
    {
        title: 'Engine',
        links: [
            {
                title: 'Обзор', href: '/engine', children: [
                    {title: 'Запуск и жизненный цикл', href: '/engine/bootstrap'},
                    {title: 'Конфигурация', href: '/engine/configuration'},
                    {title: 'Контейнер и контекст', href: '/engine/container-context'},
                    {title: 'Request и Response', href: '/engine/request-response'},
                    {title: 'Исключения', href: '/engine/exceptions'},
                    {title: 'Ошибки и ограничения', href: '/errors'},
                ],
            },
        ],
    },
    {
        title: 'Компоненты',
        links: [
            {title: 'Обзор', href: '/components'},
            {
                title: 'Console', href: '/components/console', children: [
                    {title: 'Установка', href: '/components/console/installation'},
                    {title: 'Команды', href: '/components/console/commands'},
                    {title: 'Плагины', href: '/components/console/plugins'},
                    {title: 'Сборка PHAR и BIN', href: '/components/console/packaging'},
                    {title: 'Диагностика', href: '/components/console/diagnostics'},
                ],
            },
            {title: 'Router', href: '/components/router'},
            {
                title: 'Database', href: '/components/database', children: [
                    {title: 'Настройка', href: '/components/database/setup'},
                    {title: 'Драйверы', href: '/components/database/drivers'},
                    {title: 'Eloquent', href: '/components/database/eloquent'},
                    {title: 'Запросы и транзакции', href: '/components/database/queries'},
                ],
            },
            {
                title: 'View', href: '/components/view', children: [
                    {title: 'Установка', href: '/components/view/installation'},
                    {title: 'Шаблоны', href: '/components/view/templates'},
                    {title: 'Переменные', href: '/components/view/variables'},
                    {title: 'Безопасный вывод', href: '/components/view/security'},
                ],
            },
            {
                title: 'Session', href: '/components/session', children: [
                    {title: 'Настройка', href: '/components/session/setup'},
                    {title: 'Хранилища', href: '/components/session/storage'},
                    {title: 'API', href: '/components/session/api'},
                    {title: 'Cookie и безопасность', href: '/components/session/cookies-security'},
                ],
            },
            {title: 'Middleware', href: '/components/middleware'},
            {
                title: 'Events', href: '/components/events', children: [
                    {title: 'Регистрация', href: '/components/events/registration'},
                    {title: 'Конфигурация', href: '/components/events/configuration'},
                    {title: 'Доставка событий', href: '/components/events/delivery'},
                ],
            },
            {
                title: 'Cron', href: '/components/cron', children: [
                    {title: 'Установка', href: '/components/cron/installation'},
                    {title: 'Выражения', href: '/components/cron/expressions'},
                    {title: 'Жизненный цикл', href: '/components/cron/lifecycle'},
                ],
            },
        ],
    },
    {
        title: 'Движки',
        links: [
            {title: 'Обзор', href: '/engines'},
            {
                title: 'HTTP Engine', href: '/engines/http', children: [
                    {title: 'Установка', href: '/engines/http/install'},
                    {title: 'Маршруты', href: '/engines/http/routes'},
                    {title: 'Ответы и потоковая передача', href: '/engines/http/responses'},
                    {title: 'Безопасность', href: '/engines/http/security'},
                ],
            },
            {
                title: 'WebSocket Engine', href: '/engines/ws', children: [
                    {title: 'Настройка', href: '/engines/ws/setup'},
                    {title: 'Сообщения и маршрутизация', href: '/engines/ws/messages'},
                    {title: 'Безопасность', href: '/engines/ws/security'},
                ],
            },
        ],
    },
    {
        title: 'Плагины',
        links: [
            {title: 'Обзор', href: '/plugins'},
            {
                title: 'OAuth', href: '/plugins/oauth', children: [
                    {title: 'Настройка', href: '/plugins/oauth/setup'},
                    {title: 'Потоки авторизации', href: '/plugins/oauth/flow'},
                    {title: 'Хранение токенов', href: '/plugins/oauth/storage'},
                    {title: 'Безопасность', href: '/plugins/oauth/security'},
                ],
            },
            {
                title: 'Media', href: '/plugins/media', children: [
                    {title: 'Настройка', href: '/plugins/media/setup'},
                    {title: 'Загрузка', href: '/plugins/media/uploads'},
                    {title: 'Обработка', href: '/plugins/media/processing'},
                    {title: 'Безопасность', href: '/plugins/media/security'},
                ],
            },
            {
                title: 'MultiConnect', href: '/plugins/multiconnect', children: [
                    {title: 'Настройка', href: '/plugins/multiconnect/setup'},
                    {title: 'Реестр подключений', href: '/plugins/multiconnect/registry'},
                    {title: 'Cluster adapter', href: '/plugins/multiconnect/cluster'},
                    {title: 'Жизненный цикл', href: '/plugins/multiconnect/lifecycle'},
                ],
            },
            {
                title: 'Pusher', href: '/plugins/pusher', children: [
                    {title: 'Установка', href: '/plugins/pusher/setup'},
                    {title: 'WebSocket и каналы', href: '/plugins/pusher/channels'},
                    {title: 'HTTP API', href: '/plugins/pusher/http-api'},
                    {title: 'Безопасность', href: '/plugins/pusher/security'},
                ],
            },
        ],
    },
    {
        title: 'Фреймворки',
        links: [
            {
                title: 'Web', href: '/frameworks/web', children: [
                    {title: 'Установка', href: '/frameworks/web/install'},
                    {title: 'Маршруты и представления', href: '/frameworks/web/routing-views'},
                    {title: 'Эксплуатация', href: '/frameworks/web/operations'},
                ],
            },
            {title: 'Web-Managed', href: '/frameworks/web-managed'},
            {
                title: 'WS', href: '/frameworks/ws', children: [
                    {title: 'Установка', href: '/frameworks/ws/install'},
                    {title: 'Протокол и архитектура', href: '/frameworks/ws/protocol'},
                    {title: 'Эксплуатация и безопасность', href: '/frameworks/ws/security-operations'},
                ],
            },
            {title: 'Совместимость', href: '/compatibility'},
        ],
    },
    {
        title: 'Проекты',
        links: [
            {title: 'Full', href: '/frameworks/full'},
            {
                title: 'Maestro', href: '/frameworks/maestro', children: [
                    {title: 'Процессы и ограничения', href: '/frameworks/maestro/processes'},
                ],
            },
        ],
    },
]

export const navigationPages = navigation.flatMap((group) =>
    group.links.flatMap((link) => [link, ...(link.children ?? [])])
)

export function Navigation(props) {
    return (
        <nav {...props}>
            <ul role="list">
                {/*<TopLevelNavItem href="#">Documentation</TopLevelNavItem>*/}
                {/*<TopLevelNavItem href="#">Support</TopLevelNavItem>*/}
                {navigation.map((group, groupIndex) => (
                    <NavigationGroup
                        key={group.title}
                        group={group}
                        className={groupIndex === 0 && 'md:mt-0'}
                    />
                ))}
            </ul>
        </nav>
    )
}
