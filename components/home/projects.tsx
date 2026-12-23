import MoreProjects from './more-projects'
import ProjectItem from './project'
import ProjectList from './project-list'
import ProjectRow from './project-row'
import FindrinkScene from './project-scenes/findrink'
import KeytoneScene from './project-scenes/keytone'
import LinksScene from './project-scenes/links'
import NextLensScene from './project-scenes/next-lens'
import NextSandboxScene from './project-scenes/next-sandbox'
import OpenGraphScene from './project-scenes/open-graph'
import OpenSlideScene from './project-scenes/open-slide'
import SkillsScene from './project-scenes/skills'
import SvglScene from './project-scenes/svgl'
import { Project } from '@/lib/type'

const projects: Project[] = [
  // {
  //   title: 'GH Link',
  //   description: 'A Link in Bio website configured with only a JSON file.',
  //   url: 'https://gh-link.vercel.app/',
  //   category: 'next-js',
  // },
  {
    title: 'open-slide',
    description: 'A slide framework built for agents.',
    url: 'https://open-slide.dev/',
    preview: <OpenSlideScene />,
  },
  {
    title: 'SVGL Raycast Extension',
    description: 'The Raycast extension to search SVG logos via svgl.',
    url: 'https://www.raycast.com/1weiho/svgl',
    preview: <SvglScene />,
  },
  {
    title: 'Next Lens',
    description:
      'A CLI tool for Next.js App Router to scan and list API and Page routes.',
    url: 'https://next-lens.1wei.dev/',
    preview: <NextLensScene />,
  },
  {
    title: 'Open Graph Raycast Extension',
    description: 'Preview Open Graph meta tags of a website.',
    url: 'https://www.raycast.com/1weiho/open-graph',
    preview: <OpenGraphScene />,
  },
  {
    title: 'Next Sandbox',
    description:
      'A lightweight tool for testing and monitoring server actions in Next.js.',
    url: 'https://next-sandbox.1wei.dev/',
    preview: <NextSandboxScene />,
  },
  {
    title: 'Findrink',
    description: 'A menu search platform for bubble tea brands in Taiwan.',
    url: 'https://findrink.tw/',
    preview: <FindrinkScene />,
  },
  // {
  //   title: 'rwdot',
  //   description: 'Shows your window’s Tailwind size for easier RWD.',
  //   url: 'https://www.npmjs.com/package/rwdot',
  //   category: 'npm-package',
  // },
]

/** Listed in the "More" dialog. */
const moreProjects: Project[] = [
  {
    title: 'Keytone',
    description:
      'A 3D keyboard playground with real typing sounds and dynamic lighting.',
    url: 'https://keytone.1wei.dev/',
    preview: <KeytoneScene />,
  },
  {
    title: 'Skills',
    description: 'A collection of my agent skills.',
    url: 'https://github.com/1weiho/skills',
    preview: <SkillsScene />,
  },
  {
    title: 'Links',
    description: 'A collection of links to design, tools, infra and UI.',
    url: 'https://links.1wei.dev/',
    preview: <LinksScene />,
  },
]

const Projects = () => {
  return (
    <div className="md:mt-40 mt-20">
      <h2 className="mt-16 text-3xl md:text-4xl text-black font-serif">
        Projects
      </h2>

      <ProjectList
        more={
          <MoreProjects>
            {moreProjects.map((project) => (
              <li key={project.url}>
                <ProjectRow {...project} />
              </li>
            ))}
          </MoreProjects>
        }
      >
        {projects.map((project) => (
          <li
            key={project.url}
            className="w-[85%] shrink-0 snap-start md:w-auto"
          >
            <ProjectItem {...project} />
          </li>
        ))}
      </ProjectList>
    </div>
  )
}

export default Projects
