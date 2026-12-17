"""Build the public CV with ReportLab. Run from the repository root.

Install reportlab first. The source below keeps the public document reproducible.
Output is written to both existing CV URLs so old and current links stay aligned.
"""
from pathlib import Path
from xml.sax.saxutils import escape
import reportlab

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# Embed the fonts bundled with ReportLab to avoid PDF-viewer substitution.
FONT_DIR = Path(reportlab.__file__).parent / "fonts"
for name, filename in [("CVSans", "Vera.ttf"), ("CVSans-Bold", "VeraBd.ttf"),
                       ("CVSans-Italic", "VeraIt.ttf"), ("CVSans-BoldItalic", "VeraBI.ttf")]:
    pdfmetrics.registerFont(TTFont(name, str(FONT_DIR / filename)))
pdfmetrics.registerFontFamily("CVSans", normal="CVSans", bold="CVSans-Bold",
                              italic="CVSans-Italic", boldItalic="CVSans-BoldItalic")

INK = colors.HexColor("#182B35")
JADE = colors.HexColor("#38766D")
BODY = ParagraphStyle("body", fontName="CVSans", fontSize=9.4,
                      leading=13, textColor=INK, spaceAfter=5)
SMALL = ParagraphStyle("small", parent=BODY, fontSize=9, leading=12)
TITLE = ParagraphStyle("title", parent=BODY, fontName="CVSans-Bold",
                       fontSize=25, leading=30, spaceAfter=7)
SECTION = ParagraphStyle("section", parent=BODY, fontName="CVSans-Bold",
                         fontSize=12, leading=17, textColor=JADE,
                         spaceBefore=13, spaceAfter=7)
ROLE = ParagraphStyle("role", parent=BODY, fontName="CVSans-Bold",
                      spaceBefore=7, spaceAfter=2)
BULLET = ParagraphStyle("bullet", parent=BODY, leftIndent=11,
                        firstLineIndent=-9, spaceAfter=5)


def build(output):
    story = []

    def p(text, style=BODY):
        story.append(Paragraph(text, style))

    def section(text):
        p(text, SECTION)

    def role(title, institution, dates):
        p(title + " | " + dates, ROLE)
        p(institution, SMALL)

    def bullet(text):
        p("&#8226; " + text, BULLET)

    p("Sewon Kim", TITLE)
    p('Rome, Italy | Open to relocation | <link href="mailto:sewonkim1018@gmail.com">sewonkim1018@gmail.com</link>', SMALL)
    p('<link href="https://andimsewon.github.io">andimsewon.github.io</link> | '
      '<link href="https://github.com/andimsewon">github.com/andimsewon</link> | '
      '<link href="https://www.linkedin.com/in/sewon-kim-742a492a6/">LinkedIn</link>', SMALL)
    section("Research profile")
    p("Computer Science and Engineering graduate working on knowledge-grounded retrieval "
      "and applied AI systems. At the FAO Office of Innovation, I evaluate and improve AI-generated "
      "metadata, lead user analytics, and design classification tests for the ATIO Knowledge Base. My experience "
      "includes KG-RAG research, a heritage-inspection application, and field evaluation "
      "of a beehive-monitoring system.")
    section("Education")
    role("B.S. in Computer Science and Engineering", "Jeonbuk National University, Jeonju, South Korea", "Mar 2022 - Aug 2026")
    p("GPA: 4.09/4.5 (3.64/4.0). Degree conferred August 2026.")
    p("Full-tuition Undergraduate Merit Fellowship; admitted with Highest Distinction as the top-ranked entrant in the College of Engineering.")
    p("Exchange student, Computer Science, Universiti Malaya, Kuala Lumpur | Feb - Aug 2023", SMALL)
    section("Research and professional experience")
    role("Innovation Accelerator Intern", "FAO Office of Innovation, Rome, Italy", "Jun 2026 - Present")
    bullet("Lead the review of AI-enrichment prompts for a public catalogue of 6,200+ agrifood innovation records: diagnosed error types from model logs, revised prompts in stages on a staging site, and documented pipeline faults for the developers.")
    bullet("Lead user analytics with GA4 and Python: found and fixed a tracking snippet that double-counted page views, and rebuilt reporting so that every figure is recomputed from stored raw extracts.")
    bullet("Lead the AI-validation part of an internal report on faceted classification; designed draft KoboToolbox forms with staged consent for grassroots innovations.")
    role("Undergraduate Researcher", "Natural Language Learning Lab, Jeonbuk National University", "Feb 2025 - Feb 2026")
    bullet("Developed knowledge-graph-enhanced RAG pipelines with PyTorch and LangChain for multi-hop question answering; examined retrieval and computational-efficiency trade-offs through ablation studies.")
    bullet("Designed and implemented the Flutter heritage-survey application, FastAPI backend, and PyTorch inference integration in the lab's collaborative heritage project. The public implementation uses DETA, a DETR-family detector with a ResNet-50 backbone, for four damage classes.")
    role("International Research Scholar, IITP-funded", "Korean Software Square Summer Program, Purdue University", "Jun - Aug 2025")
    bullet("Contributed to WaggleNet field-test execution, data collection, evaluation, and documentation; third author on a six-author arXiv preprint.")
    bullet("Team evaluation: 90/90 packets and 3.8 s mean latency in a 90-minute baseline test at 3-5 m; a separate 60-minute bee-yard test delivered 80/80 packets across four worker nodes. Conditions and range tests are documented in the paper.")
    story.append(PageBreak())
    p("Sewon Kim", ROLE)
    section("Publications and related software record")
    p('M. Jeon, J. Kim, S. Kim, S. Park, B. Zhang, and A. H. Smith. '
      '<b>WaggleNet: A LoRa and MQTT-Based Monitoring System for Internal and External Beehive Conditions.</b> '
      'arXiv:2512.07408, 2025. Preprint. '
      '<link href="https://arxiv.org/abs/2512.07408">https://arxiv.org/abs/2512.07408</link>')
    p("Related software copyright: <i>Integrated Survey Registration and Damage Diagnosis Management App</i>, "
      "Korea Copyright Commission, C-2025-044615, registered 28 October 2025. "
      "The certificate identifies Jeonbuk National University Industry-Academic Cooperation Foundation as author.")
    section("Selected engineering work")
    bullet('<b>SAP retrieval workbench:</b> custom inverted index, BM25 and TF-IDF, neural retrieval with SPLADE/dense embeddings, optional cross-encoder reranking, and TREC-format evaluation. '
           '<link href="https://github.com/andimsewon/ir_project">Code and evaluation notes</link>.')
    bullet('<b>Long dialogue augmentation:</b> persona-aware Korean multi-session dialogue synthesis through a vLLM-compatible LLaMA endpoint, with bounded recent context, batch processing, and run metadata. '
           '<link href="https://github.com/andimsewon/long-dialog-augment">Code</link>.')
    bullet('<b>Heritage inspection:</b> Flutter/FastAPI application integrating a DETA inference service with field surveys and Firebase synchronisation. '
           '<link href="https://github.com/andimsewon/heritage_services_app">Code and model card</link>.')
    section("Teaching experience")
    role("Teaching Assistant, Algorithms and Linux Programming", "Jeonbuk National University", "Sep - Dec 2025")
    bullet("Mentored 80+ Algorithms students and 50+ Linux Programming students; built grading scripts and rubrics for assignments and examinations.")
    section("Technical skills")
    p("<b>Programming:</b> Python, C/C++, SQL, Dart, Java")
    p("<b>AI and data:</b> PyTorch, scikit-learn, Hugging Face, LangChain, OpenCV; retrieval, knowledge graphs, NLP, computer vision, and time-series modelling")
    p("<b>Evaluation and analytics:</b> LLM evaluation, prompt design, metadata QA, GA4 Data API, KoboToolbox/XLSForm")
    p("<b>Systems:</b> FastAPI, Flask, Firebase, Docker, AWS, GCP, Git, Linux, MQTT, Flutter")
    section("Selected honours")
    bullet("President's Award for Excellence in Core Competencies, Jeonbuk National University (2025).")
    bullet("President's Award, Keun-Saram Black Belt Scholarship, US$3,400 merit scholarship (2025).")
    bullet("Excellence Award, Capstone Design Competition, two-time recipient (2024-2025).")
    bullet("Commendation, Big Data Supporters Program, Ministry of Science and ICT, Republic of Korea (2024).")
    section("Additional information")
    p("<b>Languages:</b> Korean (native), English (full professional proficiency), Japanese (upper-intermediate), Spanish (intermediate)", SMALL)
    p("<b>Certification:</b> Data Architecture Semi-Professional (DAsP), Korea Data Agency, 2025", SMALL)
    p("<b>Leadership:</b> Lead Student Representative, Big Data Supporters (2024-2025); Student Representative, Honors Residential College", SMALL)

    def footer(canvas, doc):
        # A restrained rule and page number keep printed copies easy to identify.
        canvas.setStrokeColor(JADE)
        canvas.line(48, 37, A4[0] - 48, 37)
        canvas.setFont("CVSans", 8)
        canvas.setFillColor(INK)
        canvas.drawString(48, 24, "Sewon Kim | Research and engineering")
        canvas.drawRightString(A4[0] - 48, 24, str(doc.page))

    document = SimpleDocTemplate(str(output), pagesize=A4, rightMargin=48,
                                 leftMargin=48, topMargin=42, bottomMargin=48,
                                 title="Sewon Kim - Curriculum Vitae", author="Sewon Kim")
    document.build(story, onFirstPage=footer, onLaterPages=footer)


if __name__ == "__main__":
    # Keep both the original public link and configured optimised link in sync.
    output = Path("Sewon_Kim_CV.pdf")
    build(output)
    mirrored = Path("assets/cv/Sewon_Kim_CV.optimized.pdf")
    mirrored.parent.mkdir(parents=True, exist_ok=True)
    mirrored.write_bytes(output.read_bytes())
