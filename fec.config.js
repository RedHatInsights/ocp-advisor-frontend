const { resolve } = require('path');
const { sentryWebpackPlugin } = require('@sentry/webpack-plugin');
const MinimizerPlugin = require('minimizer-webpack-plugin');

const productionJavaScriptMinimizer = {
  apply({ options }) {
    if (options.mode !== 'production') {
      return;
    }

    const { optimization } = options;
    // Webpack 5.114's JavaScript minifier miscompiles the Markdown tokenizer.
    optimization.minimizeOptions = {
      ...optimization.minimizeOptions,
      javascript: false,
    };
    optimization.minimizer = [
      new MinimizerPlugin({
        minify: MinimizerPlugin.terserMinify,
        minimizerOptions: { compress: { passes: 2 } },
      }),
      ...(optimization.minimizer ?? ['...']),
    ];
  },
};

module.exports = {
  appUrl: '/openshift/insights/advisor',
  publicPath: 'auto',
  debug: true,
  useProxy: process.env.PROXY === 'true',
  proxyVerbose: true,
  /**
   * Change to false after your app is registered in configuration files
   */
  // Class selectors (leading dots) so nested rules compile to `.ocp-advisor .foo`, not tag `ocp-advisor .foo`
  sassPrefix: '.ocp-advisor, .ocpAdvisor',
  /**
   * Add additional webpack plugins
   */
  devtool: 'hidden-source-map',
  plugins: [
    productionJavaScriptMinimizer,
    // Put the Sentry Webpack plugin after all other plugins
    ...(process.env.ENABLE_SENTRY
      ? [
          sentryWebpackPlugin({
            ...(process.env.SENTRY_AUTH_TOKEN && {
              authToken: process.env.SENTRY_AUTH_TOKEN,
            }),
            org: 'red-hat-it',
            project: 'ocp-advisor',
            moduleMetadata: ({ release }) => ({
              dsn: `https://27daee0fa0238ac7f7d5389b8ac8f825@o490301.ingest.us.sentry.io/4508683272454144`,
              org: 'red-hat-it',
              project: 'ocp-advisor',
              release,
            }),
          }),
        ]
      : []),
  ],
  ...(process.env.HOT
    ? { hotReload: process.env.HOT === 'true' }
    : { hotReload: true }),
  ...(process.env.port ? { port: parseInt(process.env.port) } : {}),
  moduleFederation: {
    exclude: ['react-router-dom'],
    shared: [
      {
        'react-router-dom': {
          singleton: true,
          import: false,
          version: '^6.3.0',
        },
      },
    ],
    exposes: {
      './RootApp': resolve(__dirname, 'src/AppEntry'),
      './ClustersPdfBuild': resolve(
        __dirname,
        'src/Components/Export/ClustersPdfBuild',
      ),
      './BuildExecReport': resolve(
        __dirname,
        'src/Components/ExecutiveReport/BuildExecReport',
      ),
    },
  },
  frontendCRDPath: 'deploy/frontend.yml',
};
