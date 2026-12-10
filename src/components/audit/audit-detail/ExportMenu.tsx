import { ChevronDown, Loader2, Download, Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { McpSetupModal } from "@/components/settings/McpSetupModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { useAuditExport } from "./use-audit-export";

/** Export dropdown (PPTX / Markdown / Claude), the "Export to Claude" dialog, and the MCP setup modal. */
export default function ExportMenu({ exportState }: { exportState: ReturnType<typeof useAuditExport> }) {
  const {
    exportingPdf,
    setExportModalOpen,
    handleExportAi,
    claudeDialogOpen,
    setClaudeDialogOpen,
    exportPrompt,
    copyExportPrompt,
    promptCopied,
    mcpConnected,
    mcpSetupOpen,
    setMcpSetupOpen,
  } = exportState;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            disabled={exportingPdf}
            data-tour="export-button"
          >
            {exportingPdf ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Export
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => setExportModalOpen(true)}>
            <Download className="h-4 w-4 mr-2 opacity-60" />
            Export PPTX
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleExportAi}>
            <Download className="h-4 w-4 mr-2 opacity-60" />
            Export Markdown
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setClaudeDialogOpen(true)}>
            <span className="mr-2 text-sm leading-none">✨</span>
            Export to Claude
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={claudeDialogOpen} onOpenChange={setClaudeDialogOpen}>
        <DialogContent className="w-80 p-4 flex flex-col gap-3">
          <DialogHeader className="gap-0.5">
            <DialogTitle className="text-sm font-medium">Export to Claude</DialogTitle>
            <DialogDescription className="text-xs">
              Copy the prompt below and paste it in Claude. It will use the Qualia MCP to fetch your audit data automatically.
            </DialogDescription>
          </DialogHeader>
          <div className="relative bg-muted rounded-lg p-3 pr-8">
            <p className="text-xs italic text-foreground leading-relaxed">"{exportPrompt}"</p>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-1.5 right-1.5 h-6 w-6"
              onClick={copyExportPrompt}
              aria-label={promptCopied ? "Copied" : "Copy prompt"}
            >
              {promptCopied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
            </Button>
          </div>
          <div className="flex gap-2">
            <Button className="flex-1" size="sm" onClick={copyExportPrompt}>
              {promptCopied ? "Copied!" : "Copy prompt"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() => window.open("https://claude.ai", "_blank")}
            >
              Open Claude
              <ExternalLink className="h-3 w-3" />
            </Button>
          </div>
          {!mcpConnected && (
            <div className="flex items-start gap-2 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-lg p-2.5 text-xs">
              <span className="shrink-0 mt-0.5">⚠️</span>
              <span>
                Qualia MCP not set up in Claude yet.{" "}
                {/* eslint-disable-next-line react/forbid-elements -- DS-PRIMITIVE-001: inline 'See how' text link inside a sentence (underline font-medium, no box); Button variant=link still adds h-10 px-4 py-2 and would break the inline sentence */}
                <button className="underline font-medium" onClick={() => setMcpSetupOpen(true)}>
                  See how →
                </button>
              </span>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <McpSetupModal open={mcpSetupOpen} onOpenChange={setMcpSetupOpen} />
    </>
  );
}
