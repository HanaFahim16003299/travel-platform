// BlogSearchForm component: Mohamed Hesham
import Form from 'next/form';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { TextLink } from '@/components/ui/TextLink';
import { MAX_KEYWORD_LENGTH, MAX_TAG_LENGTH } from '@/lib/blog';

interface BlogSearchFormProps {
  keyword: string;
  tag: string;
}

// A GET form: submitting puts the filters in the URL (/blog?keyword=...&tag=...),
// so results can be shared and the back button works. The page number is not sent,
// so a new search starts on page 1.
export function BlogSearchForm({ keyword, tag }: BlogSearchFormProps) {
  const isFiltered = keyword !== '' || tag !== '';

  return (
    // The inputs are uncontrolled. The key remounts them when the URL filters change,
    // so they always show the current filter, also after Clear.
    <Form key={`${keyword}|${tag}`} action="/blog" className="flex flex-col gap-4 sm:flex-row sm:items-start">
      <div className="sm:flex-1">
        <Input
          label="Search"
          name="keyword"
          type="search"
          defaultValue={keyword}
          maxLength={MAX_KEYWORD_LENGTH}
          hint="Matches title, tag or author."
        />
      </div>
      <div className="sm:w-48">
        <Input label="Tag" name="tag" defaultValue={tag} maxLength={MAX_TAG_LENGTH} />
      </div>
      {/* The label is 20px high and the gap 4px, so mt-6 puts the button level with the inputs. */}
      <div className="flex items-center gap-3 sm:mt-6">
        <Button type="submit">Search</Button>
        {isFiltered && (
          <TextLink href="/blog">Clear</TextLink>
        )}
      </div>
    </Form>
  );
}
