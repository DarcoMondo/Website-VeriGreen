import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, Building2, Briefcase, Euro } from 'lucide-react'
import { useAuditContext } from '../hooks/useAuditContext'
import axios from 'axios'

export default function UploadPage() {
  const navigate = useNavigate()
  const { setCompanyInfo, setUploadData } = useAuditContext()
  const [companyName, setCompanyName] = useState('')
  const [industry, setIndustry] = useState('')
  const [turnover, setTurnover] = useState('')
  const [file, setFile] = useState(null)
  const [dragActive, setDragActive] = useState(false)
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0]
      const maxSize = 100 * 1024 * 1024 // 100MB
      
      if (droppedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file only')
        setFile(null)
        return
      }
      
      if (droppedFile.size > maxSize) {
        setError(`File size (${(droppedFile.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size (100MB)`)
        setFile(null)
        return
      }
      
      setFile(droppedFile)
      setError('')
    }
  }

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0]
      const maxSize = 100 * 1024 * 1024 // 100MB
      
      if (selectedFile.type !== 'application/pdf') {
        setError('Please upload a PDF file only')
        setFile(null)
        return
      }
      
      if (selectedFile.size > maxSize) {
        setError(`File size (${(selectedFile.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size (100MB)`)
        setFile(null)
        return
      }
      
      setFile(selectedFile)
      setError('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!companyName || !industry || !file) {
      setError('Please fill in all required fields and upload a PDF')
      return
    }

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('companyName', companyName)
      formData.append('industry', industry)
      formData.append('turnover', turnover || '0')

      setCompanyInfo({ companyName, industry, turnover: parseFloat(turnover) || 0 })
      setUploadData(formData)
      navigate('/scanning')
    } catch (err) {
      setError('Failed to prepare upload. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold text-slate-900 mb-3">
            AI Greenwashing Risk Scanner
          </h1>
          <p className="text-xl text-slate-600">
            CSRD & Green Claims Directive Compliance Shield
          </p>
        </div>

        <div className="card">
          <h2 className="text-2xl font-semibold text-slate-800 mb-6 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-emerald-600" />
            Compliance Cockpit
          </h2>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Company Name *
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="input-field pl-10"
                    placeholder="Enter company name"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Industry *
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className="input-field pl-10"
                    placeholder="e.g., Manufacturing, Retail"
                    required
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Annual Turnover (€)
                </label>
                <div className="relative">
                  <Euro className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="number"
                    value={turnover}
                    onChange={(e) => setTurnover(e.target.value)}
                    className="input-field pl-10"
                    placeholder="0"
                    min="0"
                    step="1000"
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Used to estimate potential fines (up to 5% of turnover per CSRD Article 51)
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Sustainability Report (PDF) *
              </label>
              <div
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50'
                    : file
                    ? 'border-emerald-400 bg-emerald-50/50'
                    : 'border-slate-300 hover:border-emerald-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {file ? (
                  <div className="space-y-2">
                    <FileText className="w-12 h-12 text-emerald-600 mx-auto" />
                    <p className="text-slate-700 font-medium">{file.name}</p>
                    <p className="text-sm text-slate-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setFile(null)
                        if (fileInputRef.current) fileInputRef.current.value = ''
                      }}
                      className="text-sm text-red-600 hover:text-red-700"
                    >
                      Remove file
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-12 h-12 text-slate-400 mx-auto" />
                    <p className="text-slate-700 font-medium">
                      Drag and drop your PDF here, or click to browse
                    </p>
                    <p className="text-sm text-slate-500">
                      Maximum file size: 100MB
                    </p>
                  </div>
                )}
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full btn-primary text-lg py-3 flex items-center justify-center gap-2"
            >
              <Upload className="w-5 h-5" />
              Start Compliance Audit
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

