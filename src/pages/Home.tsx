import { useState, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Upload, FileText, DollarSign, Users, Package, MapPin,
  TrendingUp, AlertCircle, Lightbulb, ChevronRight,
  BarChart, PieChart, Trash2, FileSpreadsheet, Download,
  Loader2, X, Plus, Eye
} from 'lucide-react'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import { BarChart as RechartsBarChart, Bar, PieChart as RechartsPieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'

// Agent ID from workflow.json
const AGENT_ID = "6979e88ea5d355f8aa48ab30"

// TypeScript interfaces based on ACTUAL test response
interface SummaryMetrics {
  total_spend: number
  unique_suppliers: number
  unique_categories: number
  average_transaction_value: number
  total_transactions: number
}

interface CategoryBreakdown {
  category: string
  amount: number
  percentage: number
  transaction_count: number
}

interface SupplierBreakdown {
  supplier: string
  amount: number
  percentage: number
  transaction_count: number
}

interface RegionBreakdown {
  region: string
  amount: number
  percentage: number
  transaction_count: number
}

interface AnalysisResult {
  summary_metrics: SummaryMetrics
  category_breakdown: CategoryBreakdown[]
  supplier_breakdown: SupplierBreakdown[]
  region_breakdown: RegionBreakdown[]
  top_insights: string[]
  data_quality_notes: string[]
  recommendations: string[]
}

interface ErrorResult {
  error_message: string
  suggestions: string[]
}

interface AnalysisHistory {
  id: string
  date: string
  filename: string
  total_spend: number
  result: AnalysisResult
}

// Color palette for charts
const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6', '#f97316']

// Header component
function AppHeader({ onNavigate, activeView }: { onNavigate: (view: string) => void; activeView: string }) {
  return (
    <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <BarChart className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Strategic Spend Analyzer</h1>
            <p className="text-sm text-slate-400">Procurement Intelligence Platform</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={activeView === 'dashboard' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onNavigate('dashboard')}
            className={activeView === 'dashboard' ? 'bg-blue-600 hover:bg-blue-700' : 'text-slate-300 hover:text-white hover:bg-slate-700'}
          >
            Dashboard
          </Button>
          <Button
            variant={activeView === 'history' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => onNavigate('history')}
            className={activeView === 'history' ? 'bg-blue-600 hover:bg-blue-700' : 'text-slate-300 hover:text-white hover:bg-slate-700'}
          >
            Analysis History
          </Button>
        </div>
      </div>
    </header>
  )
}

// File upload zone component
function FileUploadZone({ onFileSelect, selectedFile, isLoading }: {
  onFileSelect: (file: File | null) => void
  selectedFile: File | null
  isLoading: boolean
}) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && (file.name.endsWith('.csv') || file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
      onFileSelect(file)
    }
  }, [onFileSelect])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onFileSelect(file)
    }
  }, [onFileSelect])

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
        isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-slate-600 bg-slate-800/50'
      }`}
    >
      {selectedFile ? (
        <div className="flex items-center justify-center gap-4">
          <FileSpreadsheet className="h-8 w-8 text-green-500" />
          <div className="text-left">
            <p className="text-white font-medium">{selectedFile.name}</p>
            <p className="text-sm text-slate-400">{(selectedFile.size / 1024).toFixed(2)} KB</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFileSelect(null)}
            disabled={isLoading}
            className="text-slate-400 hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <>
          <Upload className="h-12 w-12 text-slate-500 mx-auto mb-4" />
          <p className="text-white font-medium mb-2">Drop your PO data file here</p>
          <p className="text-sm text-slate-400 mb-4">or click to browse</p>
          <Input
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileInput}
            className="hidden"
            id="file-upload"
          />
          <Label htmlFor="file-upload">
            <Button asChild variant="outline" className="cursor-pointer border-slate-600 text-slate-300 hover:bg-slate-700">
              <span>Select File</span>
            </Button>
          </Label>
          <p className="text-xs text-slate-500 mt-4">Supported formats: CSV, XLSX, XLS (Max 10MB)</p>
        </>
      )}
    </div>
  )
}

// Summary cards component
function SummaryCards({ metrics }: { metrics: SummaryMetrics }) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(value)
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Total Spend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{formatCurrency(metrics.total_spend)}</div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <Users className="h-4 w-4" />
            Unique Suppliers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics.unique_suppliers}</div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <Package className="h-4 w-4" />
            Categories
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics.unique_categories}</div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Avg Transaction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{formatCurrency(metrics.average_transaction_value)}</div>
        </CardContent>
      </Card>

      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-slate-400 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Transactions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-white">{metrics.total_transactions}</div>
        </CardContent>
      </Card>
    </div>
  )
}

// Category breakdown chart component
function CategoryBreakdownChart({ data }: { data: CategoryBreakdown[] }) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(value)
  }

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <PieChart className="h-5 w-5 text-blue-500" />
          Category Breakdown
        </CardTitle>
        <CardDescription className="text-slate-400">Spend distribution by category</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <RechartsBarChart data={data} layout="vertical" margin={{ left: 20, right: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis type="number" stroke="#94a3b8" />
            <YAxis type="category" dataKey="category" stroke="#94a3b8" width={150} />
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              labelStyle={{ color: '#e2e8f0' }}
              formatter={(value: number) => [formatCurrency(value), 'Amount']}
            />
            <Bar dataKey="amount" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </RechartsBarChart>
        </ResponsiveContainer>
        <div className="mt-4 space-y-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <span className="text-sm text-slate-300">{item.category}</span>
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-400">{item.transaction_count} txns</span>
                <Badge variant="outline" className="border-blue-600 text-blue-400">{item.percentage.toFixed(2)}%</Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// Supplier breakdown table component
function SupplierBreakdownTable({ data, onSelectSupplier }: {
  data: SupplierBreakdown[]
  onSelectSupplier: (supplier: SupplierBreakdown) => void
}) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(value)
  }

  const sortedData = [...data].sort((a, b) => b.amount - a.amount).slice(0, 10)

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Users className="h-5 w-5 text-blue-500" />
          Top Suppliers
        </CardTitle>
        <CardDescription className="text-slate-400">Ranked by total spend</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="border-slate-700 hover:bg-slate-700/50">
              <TableHead className="text-slate-400">Rank</TableHead>
              <TableHead className="text-slate-400">Supplier</TableHead>
              <TableHead className="text-slate-400 text-right">Amount</TableHead>
              <TableHead className="text-slate-400 text-right">% of Total</TableHead>
              <TableHead className="text-slate-400 text-right">Transactions</TableHead>
              <TableHead className="text-slate-400 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedData.map((supplier, index) => (
              <TableRow key={index} className="border-slate-700 hover:bg-slate-700/50">
                <TableCell className="text-slate-300 font-medium">#{index + 1}</TableCell>
                <TableCell className="text-white font-medium">{supplier.supplier}</TableCell>
                <TableCell className="text-slate-300 text-right">{formatCurrency(supplier.amount)}</TableCell>
                <TableCell className="text-right">
                  <Badge variant="outline" className="border-blue-600 text-blue-400">{supplier.percentage.toFixed(2)}%</Badge>
                </TableCell>
                <TableCell className="text-slate-300 text-right">{supplier.transaction_count}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectSupplier(supplier)}
                    className="text-blue-400 hover:text-blue-300 hover:bg-slate-700"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

// Region breakdown chart component
function RegionBreakdownChart({ data }: { data: RegionBreakdown[] }) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(value)
  }

  const chartData = data.map((item, index) => ({
    ...item,
    fill: CHART_COLORS[index % CHART_COLORS.length]
  }))

  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <MapPin className="h-5 w-5 text-blue-500" />
          Regional Distribution
        </CardTitle>
        <CardDescription className="text-slate-400">Spend by geographic region</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <RechartsPieChart>
            <Pie
              data={chartData}
              dataKey="amount"
              nameKey="region"
              cx="50%"
              cy="50%"
              outerRadius={100}
              label={({ region, percentage }) => `${region}: ${percentage.toFixed(1)}%`}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
              labelStyle={{ color: '#e2e8f0' }}
              formatter={(value: number) => [formatCurrency(value), 'Amount']}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
        <div className="mt-4 space-y-2">
          {data.map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                />
                <span className="text-sm text-slate-300">{item.region}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-white font-medium">{formatCurrency(item.amount)}</span>
                <span className="text-sm text-slate-400">{item.transaction_count} txns</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// Insights panel component
function InsightsPanel({ insights }: { insights: string[] }) {
  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Lightbulb className="h-5 w-5 text-yellow-500" />
          Key Insights
        </CardTitle>
        <CardDescription className="text-slate-400">AI-generated analysis highlights</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {insights.map((insight, index) => (
            <li key={index} className="flex items-start gap-3">
              <div className="bg-blue-600 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-medium flex-shrink-0 mt-0.5">
                {index + 1}
              </div>
              <p className="text-slate-300 text-sm leading-relaxed">{insight}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// Recommendations section component
function RecommendationsSection({ recommendations, onCreateEvent }: {
  recommendations: string[]
  onCreateEvent: () => void
}) {
  return (
    <Card className="bg-slate-800 border-slate-700">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              Strategic Recommendations
            </CardTitle>
            <CardDescription className="text-slate-400">Actionable sourcing opportunities</CardDescription>
          </div>
          <Button
            onClick={onCreateEvent}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Sourcing Event
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {recommendations.map((recommendation, index) => (
            <li key={index} className="flex items-start gap-3 p-3 rounded-lg bg-slate-700/50 border border-slate-600">
              <AlertCircle className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <p className="text-slate-300 text-sm leading-relaxed">{recommendation}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

// Sourcing event modal component
function SourcingEventModal({
  isOpen,
  onClose,
  selectedSupplier,
  spendContext
}: {
  isOpen: boolean
  onClose: () => void
  selectedSupplier: SupplierBreakdown | null
  spendContext: string
}) {
  const [eventName, setEventName] = useState('')
  const [notes, setNotes] = useState('')

  const handleCreate = () => {
    // In a real app, this would send data to backend
    console.log('Creating sourcing event:', { eventName, selectedSupplier, notes })
    onClose()
    setEventName('')
    setNotes('')
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-slate-800 border-slate-700 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Create Sourcing Event</DialogTitle>
          <DialogDescription className="text-slate-400">
            Initiate a strategic sourcing initiative based on spend analysis
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="event-name" className="text-slate-300">Event Name</Label>
            <Input
              id="event-name"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g., Software Licenses RFP Q2 2026"
              className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500"
            />
          </div>

          {selectedSupplier && (
            <div className="space-y-2">
              <Label className="text-slate-300">Selected Supplier</Label>
              <div className="bg-slate-900 border border-slate-600 rounded-lg p-3">
                <p className="text-white font-medium">{selectedSupplier.supplier}</p>
                <p className="text-sm text-slate-400">
                  ${selectedSupplier.amount.toLocaleString()} ({selectedSupplier.percentage.toFixed(2)}% of total spend)
                </p>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-slate-300">Spend Context</Label>
            <div className="bg-slate-900 border border-slate-600 rounded-lg p-3">
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{spendContext}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-slate-300">Additional Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Enter any additional context, requirements, or objectives..."
              className="bg-slate-900 border-slate-600 text-white placeholder:text-slate-500 min-h-[100px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={!eventName.trim()}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Create Event
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Analysis history view component
function AnalysisHistoryView({
  history,
  onView,
  onDelete
}: {
  history: AnalysisHistory[]
  onView: (item: AnalysisHistory) => void
  onDelete: (id: string) => void
}) {
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(value)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-white mb-2">Analysis History</h2>
        <p className="text-slate-400">Access and review previous spend analyses</p>
      </div>

      {history.length === 0 ? (
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <FileText className="h-16 w-16 text-slate-600 mb-4" />
            <p className="text-slate-400 text-lg mb-2">No analysis history yet</p>
            <p className="text-slate-500 text-sm">Upload a file to perform your first analysis</p>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-slate-800 border-slate-700">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700 hover:bg-slate-700/50">
                  <TableHead className="text-slate-400">Date</TableHead>
                  <TableHead className="text-slate-400">Filename</TableHead>
                  <TableHead className="text-slate-400 text-right">Total Spend</TableHead>
                  <TableHead className="text-slate-400 text-right">Suppliers</TableHead>
                  <TableHead className="text-slate-400 text-right">Categories</TableHead>
                  <TableHead className="text-slate-400 text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id} className="border-slate-700 hover:bg-slate-700/50">
                    <TableCell className="text-slate-300">
                      {new Date(item.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </TableCell>
                    <TableCell className="text-white font-medium">{item.filename}</TableCell>
                    <TableCell className="text-slate-300 text-right">{formatCurrency(item.total_spend)}</TableCell>
                    <TableCell className="text-slate-300 text-right">{item.result.summary_metrics.unique_suppliers}</TableCell>
                    <TableCell className="text-slate-300 text-right">{item.result.summary_metrics.unique_categories}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onView(item)}
                          className="text-blue-400 hover:text-blue-300 hover:bg-slate-700"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(item.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-slate-700"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Main dashboard view component
function DashboardView({
  analysisResult,
  isLoading,
  error,
  onAnalyze,
  onClear,
  onCreateEvent,
  onSelectSupplier,
  selectedFile,
  onFileSelect
}: {
  analysisResult: AnalysisResult | null
  isLoading: boolean
  error: string | null
  onAnalyze: () => void
  onClear: () => void
  onCreateEvent: () => void
  onSelectSupplier: (supplier: SupplierBreakdown) => void
  selectedFile: File | null
  onFileSelect: (file: File | null) => void
}) {
  return (
    <div className="p-6 space-y-6">
      {/* Upload Section */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-4">Upload Purchase Order Data</h2>
        <FileUploadZone
          onFileSelect={onFileSelect}
          selectedFile={selectedFile}
          isLoading={isLoading}
        />

        <div className="flex items-center gap-3 mt-4">
          <Button
            onClick={onAnalyze}
            disabled={!selectedFile || isLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <BarChart className="h-4 w-4 mr-2" />
                Analyze Spend
              </>
            )}
          </Button>

          {analysisResult && (
            <Button
              variant="outline"
              onClick={onClear}
              disabled={isLoading}
              className="border-slate-600 text-slate-300 hover:bg-slate-700"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear Data
            </Button>
          )}

          {analysisResult && (
            <Button
              variant="outline"
              className="border-slate-600 text-slate-300 hover:bg-slate-700 ml-auto"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Dashboard
            </Button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <Card className="bg-red-950 border-red-800">
          <CardHeader>
            <CardTitle className="text-red-400 flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Analysis Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-300">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Analysis Results */}
      {analysisResult && (
        <>
          <Separator className="bg-slate-700" />

          {/* Summary Metrics */}
          <div>
            <h3 className="text-xl font-bold text-white mb-4">Summary Metrics</h3>
            <SummaryCards metrics={analysisResult.summary_metrics} />
          </div>

          {/* Visualizations Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CategoryBreakdownChart data={analysisResult.category_breakdown} />
            <RegionBreakdownChart data={analysisResult.region_breakdown} />
          </div>

          {/* Supplier Table */}
          <SupplierBreakdownTable
            data={analysisResult.supplier_breakdown}
            onSelectSupplier={onSelectSupplier}
          />

          {/* Insights and Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <InsightsPanel insights={analysisResult.top_insights} />
            <RecommendationsSection
              recommendations={analysisResult.recommendations}
              onCreateEvent={onCreateEvent}
            />
          </div>

          {/* Data Quality Notes */}
          {analysisResult.data_quality_notes && analysisResult.data_quality_notes.length > 0 && (
            <Card className="bg-slate-800 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-blue-500" />
                  Data Quality Assessment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {analysisResult.data_quality_notes.map((note, index) => (
                    <li key={index} className="flex items-start gap-2 text-slate-300 text-sm">
                      <span className="text-blue-400 mt-0.5">•</span>
                      {note}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Empty State */}
      {!analysisResult && !isLoading && !error && (
        <Card className="bg-slate-800 border-slate-700 mt-6">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <BarChart className="h-16 w-16 text-slate-600 mb-4" />
            <p className="text-slate-400 text-lg mb-2">Ready to analyze your spend data</p>
            <p className="text-slate-500 text-sm">Upload a CSV or Excel file to get started</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// Main app component
export default function Home() {
  const [activeView, setActiveView] = useState<'dashboard' | 'history'>('dashboard')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistory[]>([])
  const [showSourcingModal, setShowSourcingModal] = useState(false)
  const [selectedSupplier, setSelectedSupplier] = useState<SupplierBreakdown | null>(null)

  const handleAnalyze = async () => {
    if (!selectedFile) return

    setIsLoading(true)
    setError(null)

    try {
      // Read file content
      const fileContent = await selectedFile.text()

      // Send to agent
      const result = await callAIAgent(
        `Please analyze this spend data:\n\n${fileContent}`,
        AGENT_ID
      )

      if (result.success && result.response.status === 'success') {
        const analysisData = result.response.result as AnalysisResult
        setAnalysisResult(analysisData)

        // Add to history
        const historyItem: AnalysisHistory = {
          id: Date.now().toString(),
          date: new Date().toISOString(),
          filename: selectedFile.name,
          total_spend: analysisData.summary_metrics.total_spend,
          result: analysisData
        }
        setAnalysisHistory(prev => [historyItem, ...prev])
      } else {
        // Handle error response
        const errorData = result.response.result as ErrorResult
        setError(errorData.error_message || 'Analysis failed')
      }
    } catch (err) {
      setError('Failed to analyze file. Please try again.')
      console.error('Analysis error:', err)
    } finally {
      setIsLoading(false)
    }
  }

  const handleClear = () => {
    setSelectedFile(null)
    setAnalysisResult(null)
    setError(null)
  }

  const handleCreateEvent = () => {
    setShowSourcingModal(true)
  }

  const handleSelectSupplier = (supplier: SupplierBreakdown) => {
    setSelectedSupplier(supplier)
    setShowSourcingModal(true)
  }

  const handleViewHistory = (item: AnalysisHistory) => {
    setAnalysisResult(item.result)
    setActiveView('dashboard')
  }

  const handleDeleteHistory = (id: string) => {
    setAnalysisHistory(prev => prev.filter(item => item.id !== id))
  }

  const spendContext = analysisResult
    ? `Total Spend: $${analysisResult.summary_metrics.total_spend.toLocaleString()}\n` +
      `Categories: ${analysisResult.summary_metrics.unique_categories}\n` +
      `Suppliers: ${analysisResult.summary_metrics.unique_suppliers}\n` +
      `Top Category: ${analysisResult.category_breakdown[0]?.category} (${analysisResult.category_breakdown[0]?.percentage.toFixed(2)}%)`
    : ''

  return (
    <div className="min-h-screen bg-slate-900">
      <AppHeader onNavigate={setActiveView} activeView={activeView} />

      <main>
        {activeView === 'dashboard' ? (
          <DashboardView
            analysisResult={analysisResult}
            isLoading={isLoading}
            error={error}
            onAnalyze={handleAnalyze}
            onClear={handleClear}
            onCreateEvent={handleCreateEvent}
            onSelectSupplier={handleSelectSupplier}
            selectedFile={selectedFile}
            onFileSelect={setSelectedFile}
          />
        ) : (
          <AnalysisHistoryView
            history={analysisHistory}
            onView={handleViewHistory}
            onDelete={handleDeleteHistory}
          />
        )}
      </main>

      <SourcingEventModal
        isOpen={showSourcingModal}
        onClose={() => {
          setShowSourcingModal(false)
          setSelectedSupplier(null)
        }}
        selectedSupplier={selectedSupplier}
        spendContext={spendContext}
      />
    </div>
  )
}
