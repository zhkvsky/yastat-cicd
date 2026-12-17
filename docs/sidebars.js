/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  mainSidebar: [
    'intro',
    'getting-started',
    'api-reference',
    {
      type: 'category',
      label: 'CI/CD и DevOps',
      collapsed: false,
      items: [
        'cicd/overview',
        'cicd/rules-and-deploy',
        'cicd/security-and-quality',
        'cicd/releases-and-notifications',
      ],
    },
  ],
};

module.exports = sidebars;
