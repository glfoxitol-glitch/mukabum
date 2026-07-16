import Nav from '../components/Nav';
import Footer from '../components/Footer';
import { html } from '@/lib/static/downloads';

export default function DownloadsPage() {
  return (
    <>
      <Nav active="/downloads" />
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <Footer />
    </>
  );
}
