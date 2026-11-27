"""Content authoring contracts, using only Python's standard library."""
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
from content_markdown import ContentError, inline, md_to_html, parse


class MarkdownTests(unittest.TestCase):
    def test_front_matter_keeps_colons_and_rejects_duplicates(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'sample.md'
            path.write_text('---\ntitle: My project\nurl: https://example.com/a\ndraft: false\n---\nBody.\n')
            meta, body = parse(path)
            self.assertEqual(meta['url'], 'https://example.com/a')
            self.assertIs(meta['draft'], False)
            self.assertEqual(body, 'Body.')
            path.write_text('---\ntitle: One\ntitle: Two\n---\nBody.')
            with self.assertRaisesRegex(ContentError, 'duplicate'):
                parse(path)

    def test_escapes_html_and_preserves_code(self):
        result = inline('`**literal**` and **bold** <script>')
        self.assertEqual(result, '<code>**literal**</code> and <strong>bold</strong> &lt;script&gt;')

    def test_rejects_unsafe_links_and_images(self):
        for source in ['[click](javascript:alert)', '[click](&#106;avascript:alert)',
                       '![x](data:image/png)', '[click](//example.com)']:
            with self.subTest(source=source), self.assertRaises(ContentError):
                inline(source)

    def test_headings_lists_code_and_images(self):
        result = md_to_html('## Results\n\n- One\n- Two\n\n```python\nprint("<")\n```\n\n![Demo](/assets/demo.png)')
        self.assertIn('<h2>Results</h2>', result)
        self.assertIn('<ul><li>One</li><li>Two</li></ul>', result)
        self.assertIn('print(&quot;&lt;&quot;)', result)
        self.assertIn('loading="lazy"', result)
        self.assertIn('<h3>Results</h3>', md_to_html('## Results', heading_shift=1))


class BuildTests(unittest.TestCase):
    def setUp(self):
        import shutil
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        repo = Path(__file__).resolve().parents[1]
        for folder in ('content', 'templates'):
            shutil.copytree(repo / folder, self.root / folder)
        (self.root / 'assets/js').mkdir(parents=True)
        shutil.copy2(repo / 'assets/js/briefings.js', self.root / 'assets/js/briefings.js')
        (self.root / 'Maharsh_Jani_Resume_.pdf').write_bytes(b'%PDF-test')

    def tearDown(self):
        self.tmp.cleanup()

    def build(self, check=False):
        import contextlib
        import io
        from build import build
        with contextlib.redirect_stdout(io.StringIO()):
            return build(self.root, check=check)

    def test_complete_build_is_deterministic_and_check_is_read_only(self):
        self.assertGreater(self.build(), 0)
        self.assertEqual(self.build(), 0)
        self.assertEqual(self.build(check=True), 0)
        source = self.root / 'content/profile.md'
        lines = source.read_text().splitlines()
        source.write_text('\n'.join('headline: A new introduction.' if line.startswith('headline:') else line for line in lines) + '\n')
        before = (self.root / 'index.html').read_bytes()
        with self.assertRaisesRegex(ContentError, 'stale'):
            self.build(check=True)
        self.assertEqual((self.root / 'index.html').read_bytes(), before)
        self.build()
        self.assertEqual((self.root / 'index.html').read_text().count('A new introduction.'), 2)

    def test_rich_project_content_and_repository_are_static(self):
        source = self.root / 'content/projects/learning-dashboard.md'
        source.write_text(source.read_text() + '\n## Results\n\n**New evidence** and `{{literal}}`.\n')
        self.build()
        output = (self.root / 'projects/index.html').read_text()
        self.assertIn('<strong>New evidence</strong>', output)
        self.assertIn('<code>{{literal}}</code>', output)
        self.assertIn('https://github.com/InviteInstitute/lm-dashboard', output)
        self.assertNotIn('Loading projects', output)

    def test_renderer_changes_invalidate_generated_script_urls(self):
        self.build()
        page = self.root / 'projects/index.html'
        before = page.read_text()
        renderer = self.root / 'assets/js/briefings.js'
        renderer.write_text(renderer.read_text() + '\n// New renderer revision\n')
        with self.assertRaisesRegex(ContentError, 'stale'):
            self.build(check=True)
        self.build()
        self.assertNotEqual(page.read_text(), before)

    def test_collection_introductions_have_a_preservable_boundary(self):
        for kind in ('projects', 'experience'):
            path = self.root / 'content' / (kind + '.md')
            path.write_text(path.read_text() + '\nA short introduction.\n')
        self.build()
        for kind in ('projects', 'experience'):
            output = (self.root / kind / 'index.html').read_text()
            self.assertIn('<div class="portfolio-intro"><p>A short introduction.</p></div>', output)

    def test_project_add_draft_and_remove(self):
        source = self.root / 'content/projects/new-project.md'
        source.write_text('---\nid: new-project\ntitle: A new project\ncategory: personal\norder: 1\n---\nA real description.\n')
        self.build()
        output = self.root / 'projects/index.html'
        self.assertIn('A new project', output.read_text())
        source.write_text(source.read_text().replace('order: 1', 'order: 1\ndraft: true'))
        self.build()
        self.assertNotIn('A new project', output.read_text())
        source.unlink()
        self.assertEqual(self.build(), 0)

    def test_invalid_metadata_never_partially_writes(self):
        self.build()
        source = self.root / 'content/projects/firewatch.md'
        source.write_text(source.read_text().replace('category: personal', 'category: typo'))
        before = (self.root / 'index.html').read_bytes()
        with self.assertRaisesRegex(ContentError, 'category'):
            self.build()
        self.assertEqual((self.root / 'index.html').read_bytes(), before)

    def test_duplicate_ids_and_bad_dates_fail_clearly(self):
        source = self.root / 'content/projects/duplicate.md'
        source.write_text((self.root / 'content/projects/firewatch.md').read_text())
        with self.assertRaisesRegex(ContentError, 'duplicate projects id'):
            self.build()
        source.unlink()
        post = self.root / 'content/posts/2026-08-17-the-byte-that-lied.md'
        post.write_text(post.read_text().replace('date: 2026-08-17', 'date: 2026-02-31'))
        with self.assertRaisesRegex(ContentError, 'YYYY-MM-DD'):
            self.build()

    def test_latest_post_updates_writings_and_drafts_remove_only_generated_pages(self):
        self.build()
        path = self.root / 'content/posts/2026-09-01-new-post.md'
        path.write_text('---\ntitle: New essay\ndate: 2026-09-01\nsummary: A useful summary.\n---\nNew article text.\n')
        self.build()
        self.assertIn('New essay', (self.root / 'writings/index.html').read_text())
        rendered = self.root / 'blog/new-post/index.html'
        self.assertTrue(rendered.exists())
        manual = self.root / 'blog/manual/index.html'
        manual.parent.mkdir()
        manual.write_text('A hand-maintained page.')
        path.write_text(path.read_text().replace('summary:', 'draft: true\nsummary:'))
        with self.assertRaisesRegex(ContentError, 'stale'):
            self.build(check=True)
        self.assertTrue(rendered.exists())
        self.build()
        self.assertFalse(rendered.exists())
        self.assertTrue(manual.exists())
        self.assertIn('The byte that lied', (self.root / 'writings/index.html').read_text())
        path.unlink()
        self.assertEqual(self.build(), 0)

    def test_private_repository_link_is_not_published(self):
        source = self.root / 'content/projects/learning-dashboard.md'
        source.write_text(source.read_text().replace('order: 1', 'order: 1\nprivate: true'))
        self.build()
        self.assertNotIn('href="https://github.com/InviteInstitute/lm-dashboard"', (self.root / 'projects/index.html').read_text())


if __name__ == '__main__':
    unittest.main()
