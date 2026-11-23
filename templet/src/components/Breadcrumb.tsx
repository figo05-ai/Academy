import Link from "next/link";

interface BreadcrumbProps {
  title: string;
  items?: { label: string; href?: string }[];
}

export default function Breadcrumb({ title, items = [] }: BreadcrumbProps) {
  return (
    <section id="breadcrumb" className="bg-light">
      <div className="container">
        <div className="row">
          <div className="col-12">
            <ul className="breadcrumb d-flex align-items-center list-unstyled mb-2">
              <li className="breadcrumb_item">
                <Link href="/">الرئيسية</Link>
              </li>
              {items.map((item, index) => (
                <li key={index} className="breadcrumb_item">
                  {item.href ? <Link href={item.href}>{item.label}</Link> : item.label}
                </li>
              ))}
              <li className="breadcrumb_item active">{title}</li>
            </ul>
            <h2 className="breadcrumb_header">{title}</h2>
          </div>
        </div>
      </div>
    </section>
  );
}
