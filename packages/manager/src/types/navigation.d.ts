export interface NavigationLink {
  label: string
  url: string
}

export interface Navigation {
  header: Array<NavigationLink>
  explore: Array<NavigationLink>
  social: Array<NavigationLink>
}

export type GetNavigationResponse = Navigation
export type UpdateNavigationResponse = Navigation
