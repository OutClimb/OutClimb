package models

type NavigationInternal struct {
	Header  []NavigationLinkInternal
	Explore []NavigationLinkInternal
	Contact []NavigationLinkInternal
	Social  []NavigationLinkInternal
	Footer  []NavigationLinkInternal
}

type NavigationLinkInternal struct {
	Label string
	URL   string
}
