/** Pages that also exist as Markdown: [page, .md URL, route that renders it]. */
const markdownPages = [
  ['/', '/index.md', '/md'],
  ['/projects', '/projects.md', '/md/projects'],
  ['/projects/:slug([^/.]+)', '/projects/:slug.md', '/md/projects/:slug'],
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async rewrites() {
    return {
      beforeFiles: markdownPages.flatMap(([page, file, destination]) => [
        { source: file, destination },
        {
          source: page,
          has: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
          destination,
        },
      ]),
    };
  },
  async headers() {
    return markdownPages.map(([page, file]) => ({
      source: page,
      missing: [{ type: 'header', key: 'accept', value: '.*text/markdown.*' }],
      headers: [
        {
          key: 'Link',
          value: `<${file}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"`,
        },
        { key: 'Vary', value: 'Accept' },
      ],
    }));
  },
  webpack: (config, options) => {
    config.module.rules.push({
      test: /\.ya?ml$/,
      use: 'yaml-loader'
    });

    return config;
  },

  turbopack: {
    root: process.cwd(),
    rules: {
      '*.yaml': {
        condition: { not: 'foreign' },
        loaders: ['yaml-loader'],
        as: '*.js'
      },
      '*.yml': {
        condition: { not: 'foreign' },
        loaders: ['yaml-loader'],
        as: '*.js'
      }
    }
  }
}

module.exports = nextConfig
