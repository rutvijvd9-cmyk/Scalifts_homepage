import catalogData from './catalog.json';

export interface DivisionItem {
  slug: string;
  name: string;
  title: string;
  h1: string;
}

export interface ServiceItem {
  slug: string;
  division: string;
  divisionName: string;
  title: string;
  h1: string;
}

export interface ArticleItem {
  slug: string;
  title: string;
  h1: string;
  html: string;
}

export const divisions = catalogData.divisions as DivisionItem[];
export const services = catalogData.services as ServiceItem[];
export const articles = catalogData.articles as ArticleItem[];

export function getDivision(slug: string): DivisionItem | undefined {
  return divisions.find((d) => d.slug === slug);
}

export function getServicesByDivision(divisionSlug: string): ServiceItem[] {
  return services.filter((s) => s.division === divisionSlug);
}

export function getService(slug: string): ServiceItem | undefined {
  return services.find((s) => s.slug === slug);
}

export function getArticle(slug: string): ArticleItem | undefined {
  return articles.find((a) => a.slug === slug);
}
