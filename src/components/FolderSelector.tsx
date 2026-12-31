import { t } from "~/utils/i18n"
import { HomeIcon, type LucideProps } from "lucide-solid"
import { For, createMemo, type Component } from "solid-js"
import {
  createTreeCollection,
  TreeView,
  TreeViewBranch,
  TreeViewBranchContent,
  TreeViewBranchItem,
  TreeViewContent,
  TreeViewItem,
  TreeViewLabel,
  TreeViewNode,
  TreeViewTree,
  type TreeNodeType,
  type TreeViewNodeProps,
} from "~/components/ui/tree-view"
import { type BookmarkDataType, getFolderIcon } from "~/stores"
import { FolderIconGlyph } from "./FolderIconGlyph"

export type FolderChoice = Pick<BookmarkDataType, "id" | "title" | "url"> & {
  children?: FolderChoice[]
}

type FolderSelectorProps = { onChange: (folderId: string) => void } & (
  | { root: BookmarkDataType; value?: string }
  | { roots: FolderChoice[]; value: string; label: string }
)

type FolderNode = TreeNodeType & { children?: FolderNode[] }

const COLLECTION_ROOT_ID = "__folder-selector-root__"

const createFolderGlyph =
  (folderId: string): Component<LucideProps> =>
  (iconProps) => (
    <FolderIconGlyph name={getFolderIcon(folderId)} {...iconProps} />
  )

const toFolderNode = (folder: FolderChoice, rootId?: string): FolderNode => {
  const children = (folder.children ?? [])
    .filter((child) => !child.url)
    .map((child) => toFolderNode(child, rootId))
  const isHome = folder.id === rootId
  const icon = isHome ? HomeIcon : createFolderGlyph(folder.id)

  return {
    id: folder.id,
    name: isHome ? t("home") : folder.title,
    children,
    icon,
    expandedIcon: icon,
  }
}

const getExpandableFolderIds = (node: FolderNode): string[] => [
  ...(node.children?.length ? [node.id] : []),
  ...(node.children ?? []).flatMap(getExpandableFolderIds),
]

const FolderTreeNode = (props: TreeViewNodeProps<FolderNode>) => {
  const hasChildren = () => Boolean(props.node.children?.length)

  return (
    <TreeViewNode node={props.node} indexPath={props.indexPath}>
      {hasChildren() ? (
        <TreeViewBranch>
          <TreeViewBranchItem
            data-folder-id={props.node.id}
            icon={props.node.icon}
            expandedIcon={props.node.expandedIcon}
          >
            <span dir="auto" class="min-w-0 whitespace-normal wrap-anywhere">
              {props.node.name}
            </span>
          </TreeViewBranchItem>

          <TreeViewBranchContent>
            <For each={props.node.children}>
              {(child, index) => (
                <FolderTreeNode
                  node={child}
                  indexPath={[...props.indexPath, index()]}
                />
              )}
            </For>
          </TreeViewBranchContent>
        </TreeViewBranch>
      ) : (
        <TreeViewContent data-folder-id={props.node.id}>
          <TreeViewItem icon={props.node.icon}>
            <span dir="auto" class="min-w-0 whitespace-normal wrap-anywhere">
              {props.node.name}
            </span>
          </TreeViewItem>
        </TreeViewContent>
      )}
    </TreeViewNode>
  )
}

export const FolderSelector = (props: FolderSelectorProps) => {
  const roots = createMemo(() =>
    "root" in props
      ? [toFolderNode(props.root, props.root.id)]
      : props.roots.map((node) => toFolderNode(node))
  )
  const collection = createMemo(() =>
    createTreeCollection<FolderNode>({
      rootNode: { id: COLLECTION_ROOT_ID, name: "", children: roots() },
    })
  )
  const selectedFolderId = () =>
    "root" in props ? (props.value ?? props.root.id) : props.value
  const label = () => ("label" in props ? props.label : t("folder"))
  const initialExpandedFolders = createMemo(() => {
    if ("root" in props) return roots().flatMap(getExpandableFolderIds)
    // The browser tree can be large. Open its first level and the path to Home.
    const expanded = new Set(
      roots()
        .filter((node) => node.children?.length)
        .map((node) => node.id)
    )
    const reveal = (node: FolderNode): boolean => {
      if (node.id === selectedFolderId()) return true
      if (!node.children?.some(reveal)) return false
      expanded.add(node.id)
      return true
    }
    roots().some(reveal)
    return [...expanded]
  })

  return (
    <TreeView
      collection={collection()}
      defaultExpandedValue={initialExpandedFolders()}
      defaultFocusedValue={"roots" in props ? props.value : undefined}
      expandOnClick={false}
      selectedValue={[selectedFolderId()]}
      selectionMode="single"
      translations={{ treeLabel: label() }}
      onSelectionChange={({ selectedValue }) => {
        const folderId = selectedValue[0]
        if (folderId) props.onChange(folderId)
      }}
    >
      <TreeViewLabel class={"roots" in props ? "sr-only" : undefined}>
        {label()}
      </TreeViewLabel>
      <TreeViewTree class="max-h-52 overflow-y-auto rounded-lg border border-input bg-background p-1.5 [scrollbar-color:var(--border)_transparent]">
        <For each={collection().rootNode.children}>
          {(node, index) => (
            <FolderTreeNode node={node} indexPath={[index()]} />
          )}
        </For>
      </TreeViewTree>
    </TreeView>
  )
}

export default FolderSelector
