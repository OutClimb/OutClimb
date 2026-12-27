export interface NavigationLink {
  label: string
  url: string
}

export interface Navigation {
  header: Array<NavigationLink>
  explore: Array<NavigationLink>
  contact: Array<NavigationLink>
  social: Array<NavigationLink>
  footer: Array<NavigationLink>
}

export type GetNavigationResponse = Navigation
export type UpdateNavigationResponse = Navigation
