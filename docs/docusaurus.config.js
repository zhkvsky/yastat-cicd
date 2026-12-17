// @ts-check
const { themes: prismThemes } = require('prism-react-renderer');

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'YaStat Documentation',
  tagline: 'Модуль аналитики и аудита сервисов Яндекс 360 + CI/CD на GitHub Actions',
  favicon: 'img/logo.svg',

  url: 'https://zhkvsky.github.io',
  baseUrl: '/yastat-cicd/',

  organizationName: 'zhkvsky',
  projectName: 'yastat-cicd',
  trailingSlash: false,

  onBrokenLinks: 'throw',

  i18n: {
    defaultLocale: 'ru',
    locales: ['ru'],
  },

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  themes: ['@docusaurus/theme-mermaid'],

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: '/',
          sidebarPath: require.resolve('./sidebars.js'),
          editUrl: 'https://github.com/zhkvsky/yastat-cicd/tree/main/docs/',
        },
        blog: false,
        theme: {
          customCss: require.resolve('./src/css/custom.css'),
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      navbar: {
        title: 'YaStat',
        logo: {
          alt: 'YaStat Logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'mainSidebar',
            position: 'left',
            label: 'Документация',
          },
          {
            to: '/cicd/overview',
            label: 'CI/CD Пайплайны',
            position: 'left',
          },
          {
            href: 'https://github.com/zhkvsky/yastat-cicd/releases',
            label: 'Релизы',
            position: 'right',
          },
          {
            href: 'https://github.com/zhkvsky/yastat-cicd',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Проект',
            items: [
              { label: 'Введение', to: '/' },
              { label: 'Быстрый старт', to: '/getting-started' },
              { label: 'REST API', to: '/api-reference' },
            ],
          },
          {
            title: 'CI/CD',
            items: [
              { label: 'Архитектура пайплайна', to: '/cicd/overview' },
              { label: 'Правила и деплой', to: '/cicd/rules-and-deploy' },
              { label: 'Качество и безопасность', to: '/cicd/security-and-quality' },
              { label: 'Релизы и уведомления', to: '/cicd/releases-and-notifications' },
            ],
          },
          {
            title: 'Ссылки',
            items: [
              { label: 'GitHub Repository', href: 'https://github.com/zhkvsky/yastat-cicd' },
              { label: 'GitHub Actions', href: 'https://github.com/zhkvsky/yastat-cicd/actions' },
              { label: 'GitHub Releases', href: 'https://github.com/zhkvsky/yastat-cicd/releases' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} YaStat. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['bash', 'yaml', 'go', 'json', 'docker', 'sql'],
      },
    }),
};

module.exports = config;
